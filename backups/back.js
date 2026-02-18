using HRMS.Data;
using HRMS.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace HRMS.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class DailyReportApiController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IWebHostEnvironment _env;

        public DailyReportApiController(ApplicationDbContext db, IWebHostEnvironment env)
        {
            _db = db;
            _env = env;
        }

        // =============================
        // 🔐 Helpers (JWT Based)
        // =============================

        private int GetCurrentUserId()
        {
            return int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier));
        }

        private string GetCurrentRole()
        {
            return NormalizeRole(User.FindFirstValue(ClaimTypes.Role));
        }

        private string NormalizeRole(string role)
        {
            if (string.IsNullOrWhiteSpace(role))
                return "Employee";

            role = role.Trim().ToLower();

            return role switch
            {
                "admin" => "HR",
                "hr" => "HR",
                "intern" => "Intern",
                "manager" => "Manager",
                "gm" => "GM",
                "vp" => "VP",
                "director" => "Director",
                _ => "Employee"
            };
        }

        // ======================================================
        // ✅ SEND DAILY REPORT (API VERSION)
        // ======================================================
        [HttpPost("send")]
        public async Task<IActionResult> Send([FromForm] DailyReportApiDto dto)
        {
            var role = GetCurrentRole();

            if (role == "Director")
                return Forbid();

            int senderId = GetCurrentUserId();

            if (dto.SelectedRecipientIds == null || !dto.SelectedRecipientIds.Any())
                return BadRequest("Please select at least one recipient.");

            string attachmentPath = null;

            // ================= FILE UPLOAD =================
            if (dto.Attachment != null)
            {
                var ext = Path.GetExtension(dto.Attachment.FileName).ToLower();

                if (!new[] { ".jpg", ".jpeg", ".png", ".pdf" }.Contains(ext))
                    return BadRequest("Only JPG, PNG or PDF allowed.");

                string folder = Path.Combine(_env.WebRootPath, "uploads", "dailyreports");
                Directory.CreateDirectory(folder);

                string fileName = $"{Guid.NewGuid()}{ext}";
                string fullPath = Path.Combine(folder, fileName);

                using var stream = new FileStream(fullPath, FileMode.Create);
                await dto.Attachment.CopyToAsync(stream);

                attachmentPath = $"/uploads/dailyreports/{fileName}";
            }

            // ================= SAVE REPORT =================
            var report = new DailyReport
            {
                SenderId = senderId,
                TodaysWork = dto.TodaysWork,
                PendingWork = dto.PendingWork,
                Issues = dto.Issues,
                AttachmentPath = attachmentPath,
                CreatedDate = DateTime.Now
            };

            _db.DailyReports.Add(report);
            await _db.SaveChangesAsync();

            foreach (var receiverId in dto.SelectedRecipientIds)
            {
                _db.DailyReportRecipients.Add(new DailyReportRecipient
                {
                    ReportId = report.ReportId,
                    ReceiverId = receiverId,
                    IsRead = false
                });
            }

            await _db.SaveChangesAsync();

            return Ok(new { message = "Daily report submitted successfully" });
        }

        // ======================================================
        // ✅ MY SENT REPORTS
        // ======================================================
        [HttpGet("mysent")]
        public async Task<IActionResult> MySentReports(DateTime? selectedDate)
        {
            int senderId = GetCurrentUserId();

            IQueryable<DailyReport> query = _db.DailyReports
                .Include(r => r.Recipients)
                    .ThenInclude(rr => rr.Receiver)
                .Where(r => r.SenderId == senderId);

            if (selectedDate.HasValue)
            {
                DateTime start = selectedDate.Value.Date;
                DateTime end = start.AddDays(1);

                query = query.Where(r =>
                    r.CreatedDate >= start &&
                    r.CreatedDate < end);
            }
            else
            {
                query = query.Where(r =>
                    r.CreatedDate >= DateTime.Today.AddDays(-7));
            }

            var reports = await query
                .OrderByDescending(r => r.CreatedDate)
                .Select(r => new
                {
                    id = r.ReportId,
                    createdDate = r.CreatedDate,
                    todaysWork = r.TodaysWork,
                    pendingWork = r.PendingWork,
                    issues = r.Issues,
                    attachment = r.AttachmentPath,
                    recipients = r.Recipients.Select(rec => new
                    {
                        rec.IsRead,
                        receiverName = rec.Receiver.Name,
                        receiverRole = rec.Receiver.Role
                    })
                })
                .ToListAsync();

            return Ok(reports);
        }

        // ======================================================
        // ✅ INBOX
        // ======================================================
        [HttpGet("inbox")]
        public async Task<IActionResult> Inbox(string? search, DateTime? selectedDate)
        {
            var role = GetCurrentRole();

            if (role == "Employee" || role == "HR")
                return Forbid();

            int userId = GetCurrentUserId();
            DateTime filterDate = selectedDate?.Date ?? DateTime.Today;

            var query = _db.DailyReportRecipients
                .Include(r => r.Report)
                    .ThenInclude(rep => rep.Sender)
                .Where(r =>
                    r.ReceiverId == userId &&
                    r.Report.CreatedDate.Date == filterDate
                );

            if (!string.IsNullOrWhiteSpace(search))
            {
                search = search.ToLower();
                query = query.Where(r =>
                    r.Report.Sender.Name.ToLower().Contains(search));
            }

            var inbox = await query
                .OrderByDescending(r => r.Report.CreatedDate)
                .Select(r => new
                {
                    id = r.Id,
                    sender = r.Report.Sender.Name,
                    r.Report.TodaysWork,
                    r.Report.PendingWork,
                    r.Report.Issues,
                    r.IsRead,
                    r.Report.CreatedDate
                })
                .ToListAsync();

            return Ok(inbox);
        }

        // ======================================================
        // ✅ MARK AS READ
        // ======================================================
        [HttpPost("mark-read/{id}")]
        public async Task<IActionResult> MarkAsRead(int id)
        {
            int userId = GetCurrentUserId();

            var rec = await _db.DailyReportRecipients
                .FirstOrDefaultAsync(r => r.Id == id && r.ReceiverId == userId);

            if (rec == null)
                return NotFound();

            rec.IsRead = true;
            rec.ReadDate = DateTime.Now;

            await _db.SaveChangesAsync();

            return Ok(new { message = "Marked as read" });
        }

        // ======================================================
        // ✅ GET RECIPIENTS
        // ======================================================
        [HttpGet("recipients")]
        public async Task<IActionResult> GetRecipients()
        {
            var role = GetCurrentRole();
            var allowedRoles = new List<string>();

            switch (role)
            {
                case "Intern":
                case "Employee":
                    allowedRoles.AddRange(new[] { "Manager", "GM", "VP", "Director" });
                    break;

                case "Manager":
                    allowedRoles.AddRange(new[] { "GM", "VP", "Director" });
                    break;

                case "GM":
                    allowedRoles.AddRange(new[] { "VP", "Director" });
                    break;

                case "VP":
                    allowedRoles.Add("Director");
                    break;

                case "HR":
                    allowedRoles.AddRange(new[] { "GM", "VP", "Director" });
                    break;
            }

            var employees = await _db.Employees.ToListAsync();

            var list = employees
                .Where(e => allowedRoles.Contains(NormalizeRole(e.Role)))
                .Select(e => new
                {
                    id = e.Id,
                    name = e.Name,
                    role = NormalizeRole(e.Role)
                })
                .OrderBy(e => e.name)
                .ToList();

            return Ok(list);
        }
    }

    // ======================================================
    // DTO
    // ======================================================
    public class DailyReportApiDto
    {
        public string TodaysWork { get; set; }
        public string PendingWork { get; set; }
        public string Issues { get; set; }
        public List<int> SelectedRecipientIds { get; set; }
        public IFormFile? Attachment { get; set; }
    }
}