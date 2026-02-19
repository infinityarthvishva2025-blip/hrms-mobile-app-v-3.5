profile section complete :


inside my backups folder i have 2 files , please deeply analyze them 

EditEmployee

My_Profile

we want the exactly same functionlty on in our mobile app 

when edit form opens , the fields are already filled up 

1) view the profile data 

GET EMPLOYEE BY ID both hr and employee   GET -> http://192.168.1.75:5000/api/employees/113



backend response :
{
    "id": 113,
    "employeeCode": "IA00094",
    "name": "TUSHAR PAWAR",
    "email": "tusharpawar3687@gmail.com",
    "mobileNumber": "8605871383",
    "alternateMobileNumber": "9270271383",
    "password": "123456",
    "confirmPassword": null,
    "gender": "Male",
    "fatherName": "PANDURANG",
    "motherName": "RESHMA",
    "doB_Date": "2002-09-22T00:00:00",
    "maritalStatus": "Single",
    "experienceType": "Fresher",
    "totalExperienceYears": 0,
    "experienceCertificateFilePath": "-",
    "lastCompanyName": "-",
    "joiningDate": "2025-11-04T00:00:00",
    "department": "Finance",
    "position": "Software Developer",
    "salary": 10000.00,
    "reportingManager": "abc",
    "managerId": 36,
    "role": "Employee",
    "address": "KARVENAGAR,PUNE",
    "permanentAddress": "BARAMATI,PUNE",
    "hscPercent": 53.23,
    "graduationCourse": "BCA",
    "graduationPercent": 75.00,
    "postGraduationCourse": "MCA",
    "postGraduationPercent": 70.00,
    "aadhaarNumber": "780988529596",
    "panNumber": "GAAPP1066F",
    "accountHolderName": "TUSHAR PANDURANG PAWAR ",
    "bankName": "PUNJAB NATIONAL BANK",
    "accountNumber": "07052341000198",
    "ifsc": "PUNB0485000",
    "branch": "BARAMATI",
    "profileImagePath": "Profile_20251204154941.jpeg",
    "aadhaarFilePath": "Aadhaar_20251210144004.jpeg",
    "panFilePath": "Pan_20251210144004.jpeg",
    "passbookFilePath": "Passbook_20251210144004.jpeg",
    "tenthMarksheetFilePath": "-",
    "twelfthMarksheetFilePath": "12th_20251210144004.jpeg",
    "graduationMarksheetFilePath": "Graduation_20251210144004.jpeg",
    "postGraduationMarksheetFilePath": "-",
    "medicalDocumentFilePath": "-",
    "emergencyContactName": "GAURAV JAMDADE",
    "emergencyContactRelationship": "FRIEND",
    "emergencyContactMobile": "9823587372",
    "emergencyContactAddress": "KARVENAGAR,PUNE",
    "hasDisease": "No",
    "diseaseName": "-",
    "diseaseType": "-",
    "diseaseSince": "-",
    "medicinesRequired": "-",
    "doctorName": "-",
    "doctorContact": "-",
    "lastAffectedDate": "-",
    "createdAt": "2025-11-20T12:09:09.697",
    "status": "Inactive",
    "deactiveReason": "Absconded",
    "compOffBalance": 0,
    "lastCompOffEarnedDate": null,
    "passwordHash": "$2a$11$/N7gkkBvayeb1UgViFGzLOJzx7LpqPNQTX4UxIApEb8Xl1H5iKJnO",
    "failedLoginAttempts": 0,
    "lockoutEndUtc": null
}



to view the documents :

API:
http://192.168.1.75:5000/api/employees/ViewDocument?empCode=IA00088&fileName=Passbook_20251203173600.pdf


in params we have to pass 

empCode   IA00088

fileName  Passbook_20251203173600.pdf 

then we will see the image 


WHILE LOGIN WE GET THE 


{
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJodHRwOi8vc2NoZW1hcy54bWxzb2FwLm9yZy93cy8yMDA1LzA1L2lkZW50aXR5L2NsYWltcy9uYW1laWRlbnRpZmllciI6IjEwNyIsImh0dHA6Ly9zY2hlbWFzLm1pY3Jvc29mdC5jb20vd3MvMjAwOC8wNi9pZGVudGl0eS9jbGFpbXMvcm9sZSI6IkludGVybiIsIkVtcGxveWVlQ29kZSI6IklBMDAwODgiLCJFbXBsb3llZU5hbWUiOiJTTVJVVEkgUk9LQURFIiwiZXhwIjoxNzcxNTE1NTY5LCJpc3MiOiJIUk1TIiwiYXVkIjoiSFJNU1VzZXJzIn0.SqpXJk-7mXC5iivVq0exvh_8MZLRQHIa34qbhLoRznw",
    "role": "Intern",
    "employeeId": 107,
    "employeeCode": "IA00088",
    "employeeName": "SMRUTI ROKADE"
}




2) update the employee


 UPDATE EMPLOYEE  PUT -> api/employees/106


 backend response :

 {
    "id": 113,
    "employeeCode": "IA00094",
    "name": "TUSHAR PAWAR",
    "email": "tusharpawar3687@gmail.com",
    "mobileNumber": "8605871383",
    "alternateMobileNumber": "9270271383",
    "password": "123456",
    "confirmPassword": null,
    "gender": "Male",
    "fatherName": "PANDURANG",
    "motherName": "RESHMA",
    "doB_Date": "2002-09-22T00:00:00",
    "maritalStatus": "Single",
    "experienceType": "Fresher",
    "totalExperienceYears": 0,
    "experienceCertificateFilePath": "-",
    "lastCompanyName": "-",
    "joiningDate": "2025-01-04T00:00:00",
    "department": "Finance",
    "position": "Software Developer",
    "salary": 10000.00,
    "reportingManager": "abc",
    "managerId": 36,
    "role": "Employee",
    "address": "KARVENAGAR,PUNE",
    "permanentAddress": "BARAMATI,PUNE",
    "hscPercent": 53.23,
    "graduationCourse": "BCA",
    "graduationPercent": 75.00,
    "postGraduationCourse": "MCA",
    "postGraduationPercent": 70.00,
    "aadhaarNumber": "780988529596",
    "panNumber": "GAAPP1066F",
    "accountHolderName": "TUSHAR PANDURANG PAWAR ",
    "bankName": "PUNJAB NATIONAL BANK",
    "accountNumber": "07052341000198",
    "ifsc": "PUNB0485000",
    "branch": "BARAMATI",
    "profileImagePath": "Profile_20251204154941.jpeg",
    "aadhaarFilePath": "Aadhaar_20251210144004.jpeg",
    "panFilePath": "Pan_20251210144004.jpeg",
    "passbookFilePath": "Passbook_20251210144004.jpeg",
    "tenthMarksheetFilePath": "-",
    "twelfthMarksheetFilePath": "12th_20251210144004.jpeg",
    "graduationMarksheetFilePath": "Graduation_20251210144004.jpeg",
    "postGraduationMarksheetFilePath": "-",
    "medicalDocumentFilePath": "-",
    "emergencyContactName": "GAURAV JAMDADE",
    "emergencyContactRelationship": "FRIEND",
    "emergencyContactMobile": "9823587372",
    "emergencyContactAddress": "KARVENAGAR,PUNE",
    "hasDisease": "No",
    "diseaseName": "-",
    "diseaseType": "-",
    "diseaseSince": "-",
    "medicinesRequired": "-",
    "doctorName": "-",
    "doctorContact": "-",
    "lastAffectedDate": null,
    "createdAt": "2025-11-20T12:09:09.697",
    "status": "Inactive",
    "deactiveReason": "Absconded",
    "compOffBalance": 0,
    "lastCompOffEarnedDate": null,
    "passwordHash": "$2a$11$/N7gkkBvayeb1UgViFGzLOJzx7LpqPNQTX4UxIApEb8Xl1H5iKJnO",
    "failedLoginAttempts": 0,
    "lockoutEndUtc": null
}


  backend response :


  .Response

{
    "id": 113,
    "employeeCode": "IA00094",
    "name": "TUSHAR PAWAR",
    "email": "tusharpawar3687@gmail.com",
    "mobileNumber": "8605871383",
    "alternateMobileNumber": "9270271383",
    "password": "123456",
    "confirmPassword": null,
    "gender": "Male",
    "fatherName": "PANDURANG",
    "motherName": "RESHMA",
    "doB_Date": "2002-09-22T00:00:00",
    "maritalStatus": "Single",
    "experienceType": "Fresher",
    "totalExperienceYears": 0,
    "experienceCertificateFilePath": "-",
    "lastCompanyName": "-",
    "joiningDate": "2025-11-04T00:00:00",
    "department": "Finance",
    "position": "Software Developer",
    "salary": 10000.00,
    "reportingManager": "abc",
    "managerId": 36,
    "role": "Employee",
    "address": "KARVENAGAR,PUNE",
    "permanentAddress": "BARAMATI,PUNE",
    "hscPercent": 53.23,
    "graduationCourse": "BCA",
    "graduationPercent": 75.00,
    "postGraduationCourse": "MCA",
    "postGraduationPercent": 70.00,
    "aadhaarNumber": "780988529596",
    "panNumber": "GAAPP1066F",
    "accountHolderName": "TUSHAR PANDURANG PAWAR ",
    "bankName": "PUNJAB NATIONAL BANK",
    "accountNumber": "07052341000198",
    "ifsc": "PUNB0485000",
    "branch": "BARAMATI",
    "profileImagePath": "Profile_20251204154941.jpeg",
    "aadhaarFilePath": "Aadhaar_20251210144004.jpeg",
    "panFilePath": "Pan_20251210144004.jpeg",
    "passbookFilePath": "Passbook_20251210144004.jpeg",
    "tenthMarksheetFilePath": "-",
    "twelfthMarksheetFilePath": "12th_20251210144004.jpeg",
    "graduationMarksheetFilePath": "Graduation_20251210144004.jpeg",
    "postGraduationMarksheetFilePath": "-",
    "medicalDocumentFilePath": "-",
    "emergencyContactName": "GAURAV JAMDADE",
    "emergencyContactRelationship": "FRIEND",
    "emergencyContactMobile": "9823587372",
    "emergencyContactAddress": "KARVENAGAR,PUNE",
    "hasDisease": "No",
    "diseaseName": "-",
    "diseaseType": "-",
    "diseaseSince": "-",
    "medicinesRequired": "-",
    "doctorName": "-",
    "doctorContact": "-",
    "lastAffectedDate": "-",
    "createdAt": "2025-11-20T12:09:09.697",
    "status": "Inactive",
    "deactiveReason": "Absconded",
    "compOffBalance": 0,
    "lastCompOffEarnedDate": null,
    "passwordHash": "$2a$11$/N7gkkBvayeb1UgViFGzLOJzx7LpqPNQTX4UxIApEb8Xl1H5iKJnO",
    "failedLoginAttempts": 0,
    "lockoutEndUtc": null
}





================================================================================================



You are required to deeply analyze and understand the existing project (including file structure, API integrations, request/response models, and validation logic) before making any changes.

🔴 Primary Issue to Fix

There is an error occurring while updating an employee record:

ERROR: Update employee 107 error
Status: 400 – One or more validation errors occurred

Errors:
1) $.lastAffectedDate
   - The JSON value could not be converted to System.Nullable<DateTime>

2) model
   - The model field is required

✅ Your Task:

Identify why lastAffectedDate is failing DateTime conversion.

Ensure the value sent from the mobile app:

Matches the exact DateTime format expected by the backend

Or is sent as null if optional

Ensure the entire request model is correctly structured and not missing required fields, especially the model object.

Fix the issue without breaking any existing functionality.

🔁 Web-to-Mobile Parity (Mandatory)

There is a backup folder containing the existing HRMS web implementation.

You must:

Deeply study the web version logic

Replicate the exact same behavior, data flow, validations, and API payload structure in the mobile app

Do not introduce new logic or assumptions.

Mobile functionality must behave 100% identical to the web version.

📄 Document Viewing Requirement
📌 API to View Documents:
GET /api/employees/ViewDocument

📌 Required Query Parameters:

empCode → Example: IA00095

fileName → Example: Tenth_20251125140713.jpg

📌 Example Full URL:
http://192.168.1.75:5000/api/employees/ViewDocument?empCode=IA00095&fileName=Tenth_20251125140713.jpg

📂 How File Names Are Retrieved

The file names are obtained from the employee details API:

GET /api/employees/114

📌 Example Response Fields:
"profileImagePath": "Profile_20251203112124.jpeg",
"aadhaarFilePath": "Aadhaar_20251203112058.jpg",
"panFilePath": "Pan_20251203112058.jpg",
"passbookFilePath": "Passbook_20251203112058.pdf",
"tenthMarksheetFilePath": "Tenth_20251125140713.jpg",
"twelfthMarksheetFilePath": "Twelfth_20251203112058.jpg",
"graduationMarksheetFilePath": "Graduation_20251203112058.jpg",
"postGraduationMarksheetFilePath": "PG_20251203112058.pdf"

🚫 Critical Mobile Restriction

DO NOT open images or PDFs inside the mobile app

Documents should:

Either open externally (browser / system viewer)

Or only be downloadable / previewed via backend URL

Follow exactly the same behavior as implemented in the web application

🧠 Final Expectations

Perform deep code analysis, not surface-level fixes

Follow best coding practices

Maintain existing API contracts

Ensure:

No validation errors

No breaking changes