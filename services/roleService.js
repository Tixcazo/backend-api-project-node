//Role Service คือส่วนที่รับผิดชอบในการจัดการข้อมูลบทบาท ในระบบนี้เราจะสร้างฟังก์ชันต่างคลาสสิคแบบ 
//CRUD (Create, Read, Update, Delete) เพื่อจัดการข้อมูลบทบาทในฐานข้อมูล
const {Role, User} = require('../models')

//RoleService เป็นคลาสที่มีฟังก์ชันต่างๆ ที่ใช้ในการจัดการข้อมูลบทบาท
//การที่เราใช้ class ทำให้เราสามารถสร้างอินสแตนซ์ของ RoleService และเรียกใช้ฟังก์ชันต่างๆ ได้อย่างง่ายดาย
class RoleService{

    //ฟังก์ชัน createRole ใช้สำหรับสร้างบทบาทใหม่ในฐานข้อมูล โดยรับข้อมูลบทบาทเป็นพารามิเตอร์และใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง Role
    async createRole(roleData){
        return await Role.create(roleData)
    };

    //ฟังก์ชัน getAllRoles ใช้สำหรับดึงข้อมูลบทบาททั้งหมดจากฐานข้อมูล โดยใช้เมธอด findAll ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ User ด้วย
    async getAllRoles(){
        return await Role.findAll({
            attributes: ['Id', 'Name'],
            include: [User]
        });
    };

    //ฟังก์ชัน getRoleById ใช้สำหรับดึงข้อมูลบทบาทตาม ID โดยใช้เมธอด findByPk ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ User ด้วย
    async getRoleById(roleId){
        return await Role.findByPk(roleId, {
            attributes: ['Id', 'Name'],
            include: [User]
        });
    };

    //ฟังก์ชัน getRoleByName ใช้สำหรับดึงข้อมูลบทบาทตามชื่อ โดยใช้เมธอด findOne ของ Sequelize และกำหนดเงื่อนไขในการค้นหาด้วย where รวมถึงกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ User ด้วย
    async getRoleByName(roleName){
        return await Role.findOne({
            where: { Name: roleName },
            attributes: ['Id', 'Name'],
            include: [User]
        });
    };

    //ฟังก์ชัน updateRole ใช้สำหรับอัปเดตข้อมูลบทบาทตาม ID โดยรับข้อมูลบทบาทใหม่เป็นพารามิเตอร์และใช้เมธอด update ของ Sequelize เพื่อแก้ไขข้อมูลในตาราง Role
    async updateRole(roleId, roleData){
        const role = await Role.findByPk(roleId);
        return await role.update(roleData);
    };

    //ฟังก์ชัน deleteRole ใช้สำหรับลบบทบาทตาม ID โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาบทบาทและเมธอด destroy เพื่อทำการลบข้อมูลจากตาราง Role
    async deleteRole(roleId){
        const role = await Role.findByPk(roleId);
        return await role.destroy();
    };
};

//ถ้าเราใช้ module.exports = RoleService; เราจะต้องสร้างอินสแตนซ์ของ RoleService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new RoleService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ RoleService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new RoleService();
