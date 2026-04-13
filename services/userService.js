//User Service คือส่วนที่รับผิดชอบในการจัดการข้อมูลผู้ใช้ ในระบบนี้เราจะสร้างฟังก์ชันต่างคลาสสิคแบบ 
//CRUD (Create, Read, Update, Delete) เพื่อจัดการข้อมูลผู้ใช้ในฐานข้อมูล
const {User, Role} = require('../models')

//UserService เป็นคลาสที่มีฟังก์ชันต่างๆ ที่ใช้ในการจัดการข้อมูลผู้ใช้
//การที่เราใช้ class ทำให้เราสามารถสร้างอินสแตนซ์ของ UserService และเรียกใช้ฟังก์ชันต่างๆ ได้อย่างง่ายดาย
class UserService{

    //ฟังก์ชัน createUser ใช้สำหรับสร้างผู้ใช้ใหม่ในฐานข้อมูล โดยรับข้อมูลผู้ใช้เป็นพารามิเตอร์และใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง User
    async createUser(userData){
        return await User.create(userData)
    };

    //ฟังก์ชัน getAllUsers ใช้สำหรับดึงข้อมูลผู้ใช้ทั้งหมดจากฐานข้อมูล โดยใช้เมธอด findAll ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Role ด้วย
    async getAllUsers(){
        return await User.findAll({
            attributes: ['Id', 'FirstName', 'LastName', 'Email', 'Address', 'PhoneNumber', 'RoleId'],
            include: [Role]
        });
    };

    //ฟังก์ชัน getUserById ใช้สำหรับดึงข้อมูลผู้ใช้ตาม ID โดยใช้เมธอด findByPk ของ Sequelize และกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Role ด้วย
    async getUserById(userId){
        return await User.findByPk(userId, {
            attributes: ['Id', 'FirstName', 'LastName', 'Email', 'Address', 'PhoneNumber', 'RoleId'],
            include: [Role]
        });
    };

    //ฟังก์ชัน getUserByEmail ใช้สำหรับดึงข้อมูลผู้ใช้ตามอีเมล โดยใช้เมธอด findOne ของ Sequelize และกำหนดเงื่อนไขในการค้นหาด้วย where รวมถึงกำหนดให้แสดงเฉพาะฟิลด์ที่ต้องการและรวมข้อมูลของ Role ด้วย
    async getUserByEmail(userEmail){
        return await User.findOne({
            where: { Email: userEmail },
            attributes: ['Id', 'FirstName', 'LastName', 'Email', 'Address', 'PhoneNumber', 'encryptedPassword', 'salt', 'RoleId'],
            include: [Role]
        });
    };

    async findUserByEmail(userEmail){
        return await this.getUserByEmail(userEmail);
    };

    //ฟังก์ชัน updateUser ใช้สำหรับอัปเดตข้อมูลผู้ใช้ตาม ID โดยรับข้อมูลผู้ใช้ใหม่เป็นพารามิเตอร์และใช้เมธอด update ของ Sequelize เพื่อแก้ไขข้อมูลในตาราง User
    async updateUser(userId, userData){
        const user = await User.findByPk(userId);
        return await user.update(userData);
    };

    //ฟังก์ชัน deleteUser ใช้สำหรับลบผู้ใช้ตาม ID โดยใช้เมธอด findByPk ของ Sequelize เพื่อค้นหาผู้ใช้และเมธอด destroy เพื่อทำการลบข้อมูลจากตาราง User
    async deleteUser(userId){
        const user = await User.findByPk(userId);
        return await user.destroy();
    };
};

//ถ้าเราใช้ module.exports = UserService; เราจะต้องสร้างอินสแตนซ์ของ UserService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new UserService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ UserService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new UserService();