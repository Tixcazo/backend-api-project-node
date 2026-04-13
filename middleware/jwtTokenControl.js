//TokenControl เพื่อสร้าง โทเคน และ ตรวจสอบโทเคน
const jwtToken = require('jsonwebtoken');
require('dotenv').config();

//สร้าง class TokenControl เพื่อสร้างโทเคน และ ตรวจสอบโทเคน
//การที่เราสร้าง class TokenControl จะทำให้เราสามารถสร้างโทเคน และ ตรวจสอบโทเคน
//ได้ง่ายขึ้น และ สามารถนำไปใช้ในส่วนอื่นๆ ของโปรเจคได้ง่ายขึ้น
class TokenControl{

    //สร้างฟังก์ชัน createToken เพื่อสร้างโทเคน
    static createToken(user){
        const secretKey = process.env.SECRET_KEY || process.env.JWT_SECRET || 'dev-secret-key';

        //สร้างโทเคน โดยใช้ jwt.sign() ซึ่งจะรับข้อมูลของผู้ใช้ 
        //และ secret key เพื่อสร้างโทเคน
        //และกำหนดเวลาหมดอายุของโทเคนเป็น 1 ชั่วโมง
        return jwtToken.sign({
            id: user.id,
            username: user.username,
            email: user.email,
            role: user.role
        }, secretKey, { expiresIn: '1h' });
    };

    //สร้างฟังก์ชัน verifyToken เพื่อ ตรวจสอบโทเคน
    static verifyToken(req, res, next){

        //ตรวจสอบว่าใน header ของ request มี token หรือไม่
        const headerToken = req.header('Authorization');
        if(!headerToken) return res.status(401)
            .json({ message: 'No token provided' });

        //ตรวจสอบว่า token มีรูปแบบที่ถูกต้องหรือไม่ โดยการแยกคำว่า 
        //'Bearer' ออกจาก token
        const tokenValue = headerToken.split(' ')[1];
        if(!tokenValue) return res.status(401)
            .json({ message: 'Invalid token format' });

        try{
            const secretKey = process.env.SECRET_KEY || process.env.JWT_SECRET || 'dev-secret-key';
            //ตรวจสอบว่า token ถูกต้องหรือไม่ โดยใช้ jwt.verify() 
            //ซึ่งจะรับ token และ secret key เพื่อทำการตรวจสอบ
            const verifiedToken = jwtToken.verify(tokenValue, secretKey);
            req.user = verifiedToken;

            next();

        }catch(err){
            return res.status(401).json({ message: 'Invalid token' });
        };
    };
};

module.exports = TokenControl;