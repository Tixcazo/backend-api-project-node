// User Route: จัดการเส้นทางที่เกี่ยวข้องกับข้อมูลผู้ใช้
// endpoint ส่วนใหญ่ใช้ได้เฉพาะ Admin ส่วนการดึงข้อมูลรายคนใช้ได้กับผู้ใช้ที่ล็อกอินแล้ว
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const userService = require('../services/userService');

//WHAT: ดึงข้อมูลผู้ใช้ทั้งหมด
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก userService.getAllUsers()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) ดึงผู้ใช้ทั้งหมดจากฐานข้อมูล
// 3) คืน 200 พร้อม users data
//EDGE CASES:
// - 500: Internal Server Error
/**
 * @swagger
 * /users:
 *   get:
 *     summary: Get all users
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 *       500:
 *         description: Internal server error
 */
router.get('/', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {

    try{
        const users = await userService.getAllUsers();
        return res.status(200)
        .send({ 
            status: 'success',
            statusCode: 200,
            data:{ users: users }
        });
    }catch(error){
        return res.status(500)
        .send({ 
            status: 'error',
            statusCode: 500,
            data:{ message: 'Internal Server Error' }
        });
    };
});

//WHAT: ดึงข้อมูลผู้ใช้ตาม id
//WHO: ผู้ใช้ที่ล็อกอินแล้ว
//HOW: ใช้ verifyToken ก่อนเรียก userService.getUserById(req.params.id)
//FLOW:
// 1) ตรวจสอบ token
// 2) ดึงข้อมูลผู้ใช้ตาม id ที่รับมา
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม user data
//EDGE CASES:
// - 404: User not found
// - 500: Internal Server Error
/**
 * @swagger
 * /users/{id}:
 *   get:
 *     summary: Get user by id
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Success
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.get('/:id', tokenControl.verifyToken, async (req, res) => {

    try{
        const userId = await userService.getUserById(req.params.id);
        if(!userId){
            return res.status(404)
            .send({ 
                status: 'error',
                statusCode: 404,
                data:{ message: 'User not found' }
            });
        };
        
        return res.status(200)
        .send({ 
            status: 'success',
            statusCode: 200,
            data:{ user: userId }
        });

    }catch(error){
        return res.status(500)
        .send({ 
            status: 'error',
            statusCode: 500,
            data:{ message: 'Internal Server Error' }
        });
    };
});

//WHAT: สร้างผู้ใช้ใหม่จากฝั่ง Admin
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบอีเมลซ้ำและรหัสผ่านก่อนเรียก createUser()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) ตรวจสอบว่าอีเมลซ้ำหรือไม่ด้วย findUserByEmail()
// 3) ถ้าอีเมลซ้ำคืน 400
// 4) ตรวจสอบว่ามีรหัสผ่านหรือไม่
// 5) ถ้าไม่มีรหัสผ่านคืน 400
// 6) เข้ารหัสรหัสผ่านและสร้างผู้ใช้ใหม่
// 7) คืน 201 พร้อมข้อมูลผู้ใช้ที่สร้างแล้ว
//EDGE CASES:
// - 400: Email already exists or Password is required
// - 500: Internal Server Error
/**
 * @swagger
 * /users/add:
 *   post:
 *     summary: Create user
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *                 format: email
 *               address:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               password:
 *                 type: string
 *               roleId:
 *                 type: integer
 *     responses:
 *       201:
 *         description: User created
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/add', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
    
    try{

        //ตรวจสอบว่ามีข้อมูลซ่ำกันหรือไม่ โดยจะใช้ฟังก์ชัน findUserByEmail 
        //ของ userService เพื่อค้นหาผู้ใช้ที่มีอีเมลเดียวกันกับที่ได้รับมาจาก request body 
        //ถ้าพบว่ามีผู้ใช้ที่มีอีเมลเดียวกันอยู่แล้วจะส่ง response กลับไปพร้อมกับข้อความว่า 'Email already exists' และสถานะ 400 (Bad Request)
        const userEmailValue = req.body.Email || req.body.email;
        const existingUser = await userService.findUserByEmail(userEmailValue);
        if(existingUser){
            return res.status(400)
            .send({
                status: 'error',
                statusCode: 400,
                data:{ message: 'Email already exists' }
            });
        };
        const plainPassword = req.body.Password || req.body.password;
        if(!plainPassword){
            return res.status(400)
            .send({
                status: 'error',
                statusCode: 400,
                data:{ message: 'Password is required' }
            });
        }

        const {saltPassword, encryptedPassword} = authController.generatePassword(plainPassword);

        const user = await userService.createUser({
            FirstName: req.body.FirstName || req.body.firstName,
            LastName: req.body.LastName || req.body.lastName,
            Email: userEmailValue,
            Address: req.body.Address || req.body.address,
            PhoneNumber: req.body.PhoneNumber || req.body.phoneNumber,
            encryptedPassword: encryptedPassword,
            salt: saltPassword,
            RoleId: req.body.RoleId || req.body.roleId
        });
        return res.status(201)
        .send({
            status: 'success',
            statusCode: 201,
            data:{ user: user }
        });

    }catch(error){
        return res.status(500)
        .send({
            status: 'error',
            statusCode: 500,
            data:{ message: 'Internal Server Error' }
        });
    };
});

//WHAT: อัปเดตข้อมูลผู้ใช้ตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบผู้ใช้เดิม สร้าง updateData และเรียก updateUser()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getUserById() เพื่อตรวจสอบว่ามีผู้ใช้อยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) สร้าง updateData จาก request body
// 5) ถ้ามีการส่งรหัสผ่านมาใหม่ ให้เข้ารหัสก่อนอัปเดต
// 6) เรียก updateUser() และคืน 200 พร้อมข้อมูลล่าสุด
//EDGE CASES:
// - 404: User not found
// - 500: Internal Server Error
/**
 * @swagger
 * /users/update/{id}:
 *   put:
 *     summary: Update user
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               firstName:
 *                 type: string
 *               lastName:
 *                 type: string
 *               email:
 *                 type: string
 *               address:
 *                 type: string
 *               phoneNumber:
 *                 type: string
 *               password:
 *                 type: string
 *               roleId:
 *                 type: integer
 *     responses:
 *       200:
 *         description: User updated
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.put('/update/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
    
    try{

        const userId = await userService.getUserById(req.params.id);
        if(!userId){
            return res.status(404)
            .send({
                status: 'error',
                statusCode: 404,
                data:{ message: 'User not found' }
            });
        };

        //ตรวจสอบว่ามีข้อมูลซ่ำกันหรือไม่ โดยจะใช้ฟังก์ชัน findUserByEmail 
        //ของ userService เพื่อค้นหาผู้ใช้ที่มีอีเมลเดียวกันกับที่ได้รับมาจาก request body 
        //ถ้าพบว่ามีผู้ใช้ที่มีอีเมลเดียวกันอยู่แล้วและ ID ของผู้ใช้นั้นไม่ตรงกับ 
        //ID ที่ได้รับมาจากพารามิเตอร์ของ URL จะส่ง response กลับไปพร้อมกับข้อความว่า 
        //'Email already exists' และสถานะ 400 (Bad Request)
        const updateData = {};
        if(req.body.FirstName || req.body.firstName) updateData.FirstName = req.body.FirstName || req.body.firstName;
        if(req.body.LastName || req.body.lastName) updateData.LastName = req.body.LastName || req.body.lastName;
        if(req.body.Email || req.body.email) updateData.Email = req.body.Email || req.body.email;
        if(req.body.Address || req.body.address) updateData.Address = req.body.Address || req.body.address;
        if(req.body.PhoneNumber || req.body.phoneNumber) updateData.PhoneNumber = req.body.PhoneNumber || req.body.phoneNumber;
        if(req.body.RoleId || req.body.roleId) updateData.RoleId = req.body.RoleId || req.body.roleId;

        if(req.body.Password || req.body.password){
            const {saltPassword, encryptedPassword} = authController.generatePassword(req.body.Password || req.body.password);
            updateData.encryptedPassword = encryptedPassword;
            updateData.salt = saltPassword;
        }

        const user = await userService.updateUser(req.params.id, updateData);
        return res.status(200)
        .send({
            status: 'success',
            statusCode: 200,
            data:{ user: user }
        });

    }catch(error){
        return res.status(500)
        .send({
            status: 'error',
            statusCode: 500,
            data:{ message: 'Internal Server Error' }
        });
    };
});

//WHAT: ลบผู้ใช้ตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก deleteUser()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getUserById() เพื่อตรวจสอบว่ามีผู้ใช้อยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล ลบผู้ใช้และคืน 200 พร้อมข้อความยืนยัน
//EDGE CASES:
// - 404: User not found
// - 500: Internal Server Error
/**
 * @swagger
 * /users/delete/{id}:
 *   delete:
 *     summary: Delete user
 *     tags:
 *       - Users
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: User deleted
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.delete('/delete/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
    
    try{

        const userId = await userService.getUserById(req.params.id);
        if(!userId){
            return res.status(404)
            .send({
            status: 'error',
            statusCode: 404,
            data:{ message: 'User not found' }
        })
    };

        await userService.deleteUser(req.params.id);
        return res.status(200)
        .send({
            status: 'success',
            statusCode: 200,
            data:{ message: 'User deleted successfully' }
        });

    }catch(error){
        return res.status(500)
        .send({
            status: 'error',
            statusCode: 500,
            data:{ message: 'Internal Server Error' }
        });
    };
});

module.exports = router;