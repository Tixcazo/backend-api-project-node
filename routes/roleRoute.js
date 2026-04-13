// Role Route: จัดการเส้นทางที่เกี่ยวข้องกับบทบาทผู้ใช้
// ทุก endpoint ในไฟล์นี้ต้องยืนยันตัวตนและตรวจสอบสิทธิ์ Admin ก่อนเข้าถึง
const express = require('express');
const router = express.Router();
const authController = require('../middleware/authControl');
const tokenControl = require('../middleware/jwtTokenControl');
const roleService = require('../services/roleService');

//WHAT: ดึงข้อมูลบทบาททั้งหมด
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก roleService.getAllRoles()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) ดึงบทบาททั้งหมดจากฐานข้อมูล
// 3) คืน 200 พร้อม roles data
//EDGE CASES:
// - 500: Internal Server Error
/**
 * @swagger
 * /roles:
 *   get:
 *     summary: Get all roles
 *     tags:
 *       - Roles
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const roles = await roleService.getAllRoles();
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ roles: roles }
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

//WHAT: ดึงข้อมูลบทบาทตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนเรียก roleService.getRoleById(req.params.id)
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getRoleById() ตาม id ที่รับมา
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูลคืน 200 พร้อม role data
//EDGE CASES:
// - 404: Role not found
// - 500: Internal Server Error
/**
 * @swagger
 * /roles/{id}:
 *   get:
 *     summary: Get role by id
 *     tags:
 *       - Roles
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
 *         description: Role not found
 */
router.get('/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const roleId = await roleService.getRoleById(req.params.id);
		if(!roleId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Role not found' }
			});
		};

		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ role: roleId }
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

//WHAT: สร้างบทบาทใหม่
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole จากนั้นตรวจสอบชื่อบทบาทซ้ำก่อนเรียก createRole()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) อ่านชื่อ role จาก request body
// 3) ตรวจสอบชื่อซ้ำด้วย getRoleByName()
// 4) ถ้าชื่อซ้ำคืน 400
// 5) ถ้าไม่ซ้ำสร้าง role ใหม่และคืน 201
//EDGE CASES:
// - 400: Role already exists
// - 500: Internal Server Error
/**
 * @swagger
 * /roles/add:
 *   post:
 *     summary: Create role
 *     tags:
 *       - Roles
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 example: Admin
 *     responses:
 *       201:
 *         description: Role created
 *       400:
 *         description: Role already exists
 */
router.post('/add', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const roleName = req.body.Name || req.body.name;
		const existingRole = await roleService.getRoleByName(roleName);
		if(existingRole){
			return res.status(400)
			.send({
				status: 'error',
				statusCode: 400,
				data:{ message: 'Role already exists' }
			});
		};

		const role = await roleService.createRole({
			Name: roleName
		});
		return res.status(201)
		.send({
			status: 'success',
			statusCode: 201,
			data:{ role: role }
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

//WHAT: อัปเดตข้อมูลบทบาทตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก updateRole()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getRoleById() เพื่อตรวจสอบว่า role มีอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล สร้าง updateData และเรียก updateRole()
// 5) คืน 200 พร้อมข้อมูลที่อัปเดตแล้ว
//EDGE CASES:
// - 404: Role not found
// - 500: Internal Server Error
/**
 * @swagger
 * /roles/update/{id}:
 *   put:
 *     summary: Update role
 *     tags:
 *       - Roles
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
 *               name:
 *                 type: string
 *     responses:
 *       200:
 *         description: Role updated
 *       404:
 *         description: Role not found
 */
router.put('/update/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const roleId = await roleService.getRoleById(req.params.id);
		if(!roleId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Role not found' }
			});
		};

		const updateData = {};
		if(req.body.Name || req.body.name){
			updateData.Name = req.body.Name || req.body.name;
		}

		const role = await roleService.updateRole(req.params.id, updateData);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ role: role }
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

//WHAT: ลบบทบาทตาม id
//WHO: Admin เท่านั้น
//HOW: ใช้ verifyToken และ forAdminRole ก่อนตรวจสอบข้อมูลเดิมและเรียก deleteRole()
//FLOW:
// 1) ตรวจสอบ token และสิทธิ์ Admin
// 2) เรียก getRoleById() เพื่อตรวจสอบว่า role มีอยู่จริง
// 3) ถ้าไม่พบข้อมูลคืน 404
// 4) ถ้าพบข้อมูล ลบ role และคืน 200 พร้อมข้อความยืนยัน
//EDGE CASES:
// - 404: Role not found
// - 500: Internal Server Error
/**
 * @swagger
 * /roles/delete/{id}:
 *   delete:
 *     summary: Delete role
 *     tags:
 *       - Roles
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
 *         description: Role deleted
 *       404:
 *         description: Role not found
 */
router.delete('/delete/:id', tokenControl.verifyToken, authController.forAdminRole, async (req, res) => {
	try{
		const roleId = await roleService.getRoleById(req.params.id);
		if(!roleId){
			return res.status(404)
			.send({
				status: 'error',
				statusCode: 404,
				data:{ message: 'Role not found' }
			});
		};

		await roleService.deleteRole(req.params.id);
		return res.status(200)
		.send({
			status: 'success',
			statusCode: 200,
			data:{ message: 'Role deleted successfully' }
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
