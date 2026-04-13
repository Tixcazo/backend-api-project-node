//Authorization control middleware เป็น middleware ที่ใช้ในการตรวจสอบสิทธิ์ของผู้ใช้
//เพื่อให้สามารถเข้าถึง resource ต่างๆ ได้ตามสิทธิ์ที่กำหนดไว้
//โดยจะตรวจสอบว่า ผู้ใช้มีสิทธิ์ในการเข้าถึง resource นั้นๆ หรือไม่
//ถ้าผู้ใช้ไม่มีสิทธิ์ในการเข้าถึง resource นั้นๆ จะส่ง response กลับไปว่า 
//'Forbidden' หรือ 'Unauthorized' ตามแต่กรณี

const crypto = require('crypto');

class authControl{

    //สร้างฟังก์ชัน generatePassword เพื่อสร้างรหัสผ่านที่เข้ารหัสแล้ว
    //โดยจะรับรหัสผ่านที่ผู้ใช้กรอกเข้ามา และทำการเข้ารหัสรหัสผ่านนั้นๆ
    static generatePassword(password){

        //สร้าง salt password โดยใช้ crypto.randomBytes() ซึ่งจะสร้างค่า salt password แบบสุ่ม
        //และกำหนดขนาดของ salt password เป็น 32 bytes
        const saltPassword = crypto.randomBytes(32)

        //จากนั้นจะใช้ crypto.pbkdf2Sync() เพื่อทำการเข้ารหัสรหัสผ่าน โดยจะรับรหัสผ่านที่ผู้ใช้กรอกเข้ามา 
        //และ salt password ที่สร้างขึ้นมา และกำหนดจำนวนรอบในการเข้ารหัสเป็น 10000 รอบ และกำหนดขนาดของ 
        //hash password เป็น 64 bytes และใช้ algorithm 'sha512' ในการเข้ารหัส
        const hashPassword = crypto.pbkdf2Sync(password, saltPassword, 10000, 64, 'sha512');

        return{

            saltPassword: saltPassword, //ส่งกลับค่า salt password และ hash password ที่ได้จากการเข้ารหัสรหัสผ่าน
            encryptedPassword: hashPassword//ส่งกลับค่า hash password ที่ได้จากการเข้ารหัสรหัสผ่าน
        }
    };

    //สร้างฟังก์ชัน verifyPassword เพื่อ ตรวจสอบรหัสผ่านที่ผู้ใช้กรอกเข้ามา ว่าตรงกับรหัสผ่านที่เข้ารหัสไว้หรือไม่
    //โดยจะรับรหัสผ่านที่ผู้ใช้กรอกเข้ามา และ salt password และ encrypted password ที่ได้จากการเข้ารหัสรหัสผ่าน
    static verifyPassword(password, saltPassword, encryptedPassword){

        //จากนั้นจะใช้ crypto.pbkdf2Sync() เพื่อทำการเข้ารหัสรหัสผ่านที่ผู้ใช้กรอกเข้ามา โดยจะรับรหัสผ่านที่ผู้ใช้กรอกเข้ามา 
        //และ salt password ที่ได้จากการเข้ารหัสรหัสผ่าน และกำหนดจำนวนรอบในการเข้ารหัสเป็น 10000 รอบ 
        //และกำหนดขนาดของ hash password เป็น 64 bytes และใช้ algorithm 'sha512' ในการเข้ารหัส
        const hashPassword = crypto.pbkdf2Sync(password, saltPassword, 10000, 64, 'sha512');

        //จากนั้นจะใช้ Buffer.from() เพื่อแปลงค่า hash password และ encrypted password ที่ได้จากการเข้ารหัสรหัสผ่าน 
        //เป็น buffer และใช้ equals() เพื่อเปรียบเทียบว่า hash password ที่ได้จากการเข้ารหัสรหัสผ่านที่ผู้ใช้กรอกเข้ามา กับ encrypted password 
        //ที่ได้จากการเข้ารหัสรหัสผ่านที่เก็บไว้ในฐานข้อมูลนั้นๆ ตรงกันหรือไม่
        return Buffer.from(hashPassword).equals(encryptedPassword);
    };

    //สร้างฟังก์ชัน forAdminRole เพื่อ ตรวจสอบว่า role ของผู้ใช้ที่ได้จากการตรวจสอบ token เป็น 'admin' หรือไม่
    static forAdminRole(req, res, next){

        //ถ้า role ของผู้ใช้ที่ได้จากการตรวจสอบ token ไม่ใช่ 'Admin' จะส่ง response กลับไปว่า 'Only Admin can access this resource'
        if(req.user.role !== 'Admin'){

            return res.status(403).json({ message: 'Only Admin can access this resource' });

        }else{

            next();
        }
    };

    //สร้างฟังก์ชัน RegisteredValidation เพื่อ ตรวจสอบข้อมูลที่ผู้ใช้กรอกเข้ามาในการสมัครสมาชิก ว่าถูกต้องหรือไม่
    static RegisteredValidation(userData){

        const error = [];
        const requiredFields = ['FirstName', 'LastName', 'Email', 'Address', 'PhoneNumber', 'Password'];

        //ตรวจสอบว่า ข้อมูลที่ผู้ใช้กรอกเข้ามา มีครบทุก field ที่กำหนดไว้หรือไม่ โดยการใช้ for...of loop เพื่อวนลูปตรวจสอบแต่ละ field ที่กำหนดไว้ใน requiredFields
        //Object.entries() จะทำการแปลง object เป็น array ของ key-value pairs ซึ่งในที่นี้จะทำให้เราสามารถเข้าถึง index และ field ของแต่ละ field ที่กำหนดไว้ใน requiredFields ได้
        for(const [index, field] of Object.entries(requiredFields)){
            if(!userData[field]){
                error.push(`${field} is required`);
            };
        };

        //ตรวจสอบว่า ข้อมูลที่ผู้ใช้กรอกเข้ามา มีรูปแบบที่ถูกต้องหรือไม่ โดยการใช้ regular expression ในการตรวจสอบรูปแบบของ email และ phone number
        if(userData.Email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.Email)){
            error.push('Invalid email format');
        };

        //ตรวจสอบว่า ข้อมูลที่ผู้ใช้กรอกเข้ามา มีรูปแบบที่ถูกต้องหรือไม่ โดยการใช้ regular expression ในการตรวจสอบรูปแบบของ email และ phone number
        if(userData.PhoneNumber && !/^\d{10}$/.test(userData.PhoneNumber)){
            error.push('Invalid phone number format');
        };

        return{

            //ส่งกลับค่า isValid เป็น true ถ้าไม่มี error และ false ถ้ามี error และส่งกลับค่า error ที่เป็น array ของ error ที่เกิดขึ้นในการตรวจสอบข้อมูลที่ผู้ใช้กรอกเข้ามา
            isValid: error.length === 0,
            //ส่งกลับค่า error ที่เป็น array ของ error ที่เกิดขึ้นในการตรวจสอบข้อมูลที่ผู้ใช้กรอกเข้ามา
            errors: error
        };
    };
};

module.exports = authControl;