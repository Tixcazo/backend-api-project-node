// Auth Route: จัดการเส้นทางสำหรับการสมัครสมาชิกและเข้าสู่ระบบ
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const userService = require('../services/userService');


//WHAT: สมัครสมาชิกผู้ใช้ใหม่
//WHO: ผู้ใช้ทั่วไปเข้าถึงได้โดยไม่ต้องล็อกอิน
//HOW: ตรวจสอบข้อมูลสมัครสมาชิก ตรวจสอบอีเมลซ้ำ เข้ารหัสรหัสผ่าน แล้วเรียก createUser()
//FLOW:
// 1) อ่านข้อมูลจาก request body
// 2) ตรวจสอบความถูกต้องด้วย RegisteredValidation()
// 3) ถ้าข้อมูลไม่ผ่านคืน 400 พร้อมรายการ validation errors
// 4) ตรวจสอบอีเมลซ้ำด้วย getUserByEmail()
// 5) ถ้าอีเมลซ้ำคืน 400
// 6) เข้ารหัสรหัสผ่านและสร้างผู้ใช้ใหม่
// 7) คืน 201 เมื่อสร้างผู้ใช้สำเร็จ
//EDGE CASES:
// - 400: Validation failed or Email already exists
// - 500: Internal Server Error
/**
 * @swagger
 * /auth/register:
 *   post:
 *     summary: Register user
 *     description: Create a new user account.
 *     tags:
 *       - Auth
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - firstName
 *               - lastName
 *               - email
 *               - address
 *               - phoneNumber
 *               - password
 *             properties:
 *               firstName:
 *                 type: string
 *                 example: John
 *               lastName:
 *                 type: string
 *                 example: Doe
 *               email:
 *                 type: string
 *                 format: email
 *                 example: john@example.com
 *               address:
 *                 type: string
 *                 example: Bangkok, Thailand
 *               phoneNumber:
 *                 type: string
 *                 example: 0812345678
 *               password:
 *                 type: string
 *                 example: 123456
 *               roleId:
 *                 type: integer
 *                 example: 2
 *     responses:
 *       201:
 *         description: User created successfully
 *       400:
 *         description: Validation failed or email already exists
 *       500:
 *         description: Internal server error
 */
router.post('/register', async (req, res) => {
    const {firstName, lastName, email, address, phoneNumber, password} = req.body;

    try{

        //1# Start Process: เริ่มต้นด้วยการตรวจสอบข้อมูล
        //ตรวจสอบข้อมูลที่ผู้ใช้กรอกเข้ามาในการสมัครสมาชิก ว่าถูกต้องหรือไม่ โดยจะใช้ฟังก์ชัน RegisteredValidation ของ authController 
        //เพื่อทำการตรวจสอบข้อมูลที่กรอกเข้ามา และถ้าข้อมูลไม่ถูกต้องจะส่ง response กลับไปว่า 'Bad Request' พร้อมกับรายละเอียดของข้อผิดพลาดที่เกิดขึ้น
        const registValidation = authController.RegisteredValidation({
            FirstName: req.body.FirstName || firstName,
            LastName: req.body.LastName || lastName,
            Email: req.body.Email || email,
            Address: req.body.Address || address,
            PhoneNumber: req.body.PhoneNumber || phoneNumber,
            Password: req.body.Password || password
        });
        if(!registValidation.isValid){
            return res.status(400)
            .send({ 
                status: 'error',
                statusCode: 400,
                data:{ validation: registValidation.errors }
            });
        };

        //2# Check Email: ตรวจสอบว่า email ที่ผู้ใช้กรอกเข้ามาในการสมัครสมาชิก
        //ตรวจสอบว่า email ที่ผู้ใช้กรอกเข้ามาในการสมัครสมาชิกนั้นๆ มีอยู่ในฐานข้อมูลหรือไม่ โดยใช้ฟังก์ชัน getUserByEmail ของ userService 
        //เพื่อดึงข้อมูลผู้ใช้ตามอีเมลที่กรอกเข้ามา และถ้าพบว่ามี email นั้นๆ อยู่ในฐานข้อมูลแล้ว จะส่ง response กลับไปว่า 'Email already exists'
        const userEmailValue = req.body.Email || email;
        const userEmail = await userService.getUserByEmail(userEmailValue);
        if(userEmail){
            return res.status(400)
            .send({ 
                status: 'error',
                statusCode: 400,
                data:{ message: 'Email already exists' }
            });
        };

        //3# Final Process: สร้างผู้ใช้ใหม่ในฐานข้อมูล
        //ถ้า email ที่ผู้ใช้กรอกเข้ามาในการสมัครสมาชิกนั้นๆ ไม่มีอยู่ในฐานข้อมูลแล้ว จะทำการสร้างผู้ใช้ใหม่ในฐานข้อมูล โดยจะใช้ฟังก์ชัน generatePassword ของ authController 
        //เพื่อสร้างรหัสผ่านที่เข้ารหัสแล้ว และใช้ฟังก์ชัน createUser ของ userService เพื่อเพิ่มข้อมูลผู้ใช้ใหม่ลงในตาราง User ในฐานข้อมูล
        const plainPassword = req.body.Password || password;
        const {saltPassword, encryptedPassword} = authController.generatePassword(plainPassword);
        const createNewUser = await userService.createUser({
            FirstName: req.body.FirstName || firstName,
            LastName: req.body.LastName || lastName,
            Email: userEmailValue,
            Address: req.body.Address || address,
            PhoneNumber: req.body.PhoneNumber || phoneNumber,
            encryptedPassword: encryptedPassword,
            salt: saltPassword,
            RoleId: req.body.RoleId || req.body.roleId || 2
        });
        if(createNewUser){
            return res.status(201)
            .send({ 
                status: 'success',
                statusCode: 201,
                data:{ message: `User ${firstName} ${lastName} created successfully` }
            });
        }

    }catch(error){
        return res.status(500).send({ 
            status: 'error',
            statusCode: 500,
            data: { message: 'Internal Server Error' }
        });
    };
});

//WHAT: เข้าสู่ระบบและรับ JWT token
//WHO: ผู้ใช้ทั่วไปเข้าถึงได้โดยไม่ต้องล็อกอิน
//HOW: ตรวจสอบอีเมล ตรวจสอบรหัสผ่าน แล้วสร้าง token ผ่าน tokenControl.createToken()
//FLOW:
// 1) อ่าน email และ password จาก request body
// 2) ค้นหาผู้ใช้ด้วย getUserByEmail()
// 3) ถ้าไม่พบผู้ใช้คืน 400
// 4) ตรวจสอบรหัสผ่านด้วย verifyPassword()
// 5) ถ้ารหัสผ่านไม่ถูกต้องคืน 400
// 6) ถ้าถูกต้อง สร้าง token และคืน 200 พร้อมข้อมูลผู้ใช้
//EDGE CASES:
// - 400: Invalid email or password
// - 500: Internal Server Error
/**
 * @swagger
 * /auth/login:
 *   post:
 *     summary: User login
 *     description: Login with email and password to receive JWT token.
 *     tags:
 *       - Auth
 *     security: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 example: admin@startupnodeapi.com
 *               password:
 *                 type: string
 *                 example: 1234
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: success
 *                 statusCode:
 *                   type: integer
 *                   example: 200
 *                 data:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: Login successful
 *                     id:
 *                       type: integer
 *                       example: 1
 *                     firstname:
 *                       type: string
 *                       example: System
 *                     lastname:
 *                       type: string
 *                       example: Admin
 *                     token:
 *                       type: string
 *                       example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *       400:
 *         description: Invalid email or password
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status:
 *                   type: string
 *                   example: error
 *                 statusCode:
 *                   type: integer
 *                   example: 400
 *                 data:
 *                   type: object
 *                   properties:
 *                     message:
 *                       type: string
 *                       example: Invalid email or password
 *       500:
 *         description: Internal server error
 */
router.post('/login', async (req, res) => {
    const {email, password} = req.body;

    try{
        //1# Start Process: เริ่มต้นด้วยการตรวจสอบข้อมูล
        //ตรวจสอบข้อมูลที่ผู้ใช้กรอกเข้ามาในการ login ว่าถูกต้องหรือไม่ โดยจะใช้ฟังก์ชัน getUserByEmail ของ userService 
        //เพื่อดึงข้อมูลผู้ใช้ตามอีเมลที่กรอกเข้ามา และถ้าพบว่ามี email นั้นๆ อยู่ในฐานข้อมูลแล้ว จะทำการตรวจสอบรหัสผ่านที่กรอกเข้ามาว่าตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูลหรือไม่ โดยใช้ฟังก์ชัน verifyPassword ของ authController 
        //ถ้ารหัสผ่านที่กรอกเข้ามาไม่ตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูล จะส่ง response กลับไปว่า 'Invalid email or password'
        const userEmail = await userService.getUserByEmail(email);
        if(!userEmail){
            return res.status(400)
            .send({ 
                status: 'error',
                statusCode: 400,
                data:{ message: 'Invalid email or password' }
            });
        };

        //2# Validate Password: ตรวจสอบรหัสผ่านที่กรอกเข้ามาว่าตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูลหรือไม่
        //ถ้าพบว่ามี email นั้นๆ อยู่ในฐานข้อมูลแล้ว จะทำการตรวจสอบรหัสผ่านที่กรอกเข้ามาว่าตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูลหรือไม่ โดยใช้ฟังก์ชัน verifyPassword ของ authController 
        //เพื่อทำการตรวจสอบรหัสผ่านที่กรอกเข้ามาว่าตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูลหรือไม่ โดยจะรับรหัสผ่านที่กรอกเข้ามาในการ login และ salt password และ encrypted password 
        //ที่ได้จากการเข้ารหัสรหัสผ่านที่เก็บไว้ในฐานข้อมูล และถ้ารหัสผ่านที่กรอกเข้ามาไม่ตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูล จะส่ง response กลับไปว่า 'Invalid email or password'
        const verifyPassword = authController.verifyPassword(password, userEmail.salt, userEmail.encryptedPassword);
        if(!verifyPassword){
            return res.status(400)
            .send({
                status: 'error',
                statusCode: 400,
                data:{ message: 'Invalid email or password' }
           });
        };

        //3# Final Process: Login สำเร็จ และสร้าง token ให้กับผู้ใช้
        //ถ้ารหัสผ่านที่กรอกเข้ามาในการ login ตรงกับรหัสผ่านที่เข้ารหัสไว้ในฐานข้อมูล จะทำการ login สำเร็จ และสร้าง token ให้กับผู้ใช้ 
        //โดยจะใช้ฟังก์ชัน generateToken ของ authController เพื่อสร้าง token และส่ง response กลับไปว่า 'Login successful' พร้อมกับ token ที่สร้างขึ้นมา
        const token = tokenControl.createToken({
            id: userEmail.Id,
            username: `${userEmail.FirstName} ${userEmail.LastName}`,
            email: userEmail.Email,
            role: userEmail.Role ? userEmail.Role.Name : undefined
        });
        return res.status(200)
        .send({ 
            status: 'success',
            statusCode: 200,
            data:{ 
                message: 'Login successful',
                id: userEmail.Id,
                firstname: userEmail.FirstName,
                lastname: userEmail.LastName,
                token: token
             }
        });

    }catch(error){
        return res.status(500).send({ 
            status: 'error',
            statusCode: 500,
            data: { message: 'Internal Server Error' }
        });
    };
});

module.exports = router;