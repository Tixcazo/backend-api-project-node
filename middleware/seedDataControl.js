//Seed Data Control Middleware คือ Middleware ที่ใช้ในการควบคุมการทำงานของ Seed Data ในระบบ 
//โดยจะมีหน้าที่ในการตรวจสอบและจัดการกับข้อมูลที่ถูกนำเข้ามาในระบบผ่าน Seed Data เพื่อให้แน่ใจว่าข้อมูลที่ถูกนำเข้ามานั้นถูกต้องและไม่ทำให้เกิดปัญหาในระบบ
//โตยในที่นี้การ Seed Data จะมาจากไฟล์ JSON ที่ถูกเก็บไว้ในโฟลเดอร์ 'exampleData' ซึ่งจะมีข้อมูลที่ต้องการนำเข้ามาในระบบ

const dataModel = require('../models');
const fs = require('fs');
const path = require('path');
const authControl = require('./authControl');

//สร้างฟังก์ชัน readSeedData เพื่ออ่านข้อมูลจากไฟล์ JSON ที่ระบุ และแปลงข้อมูลที่อ่านมาเป็นวัตถุ JavaScript
function readSeedData(filename){

    try{

        //path.join() เพื่อสร้างเส้นทางของไฟล์ JSON ที่ต้องการอ่าน โดยใช้ __dirname เพื่อระบุโฟลเดอร์ปัจจุบัน และ '..' เพื่อขึ้นไปยังโฟลเดอร์หลัก จากนั้นจึงระบุโฟลเดอร์ 'exampleData' และชื่อไฟล์ที่ต้องการอ่าน
        const filePath = path.join(__dirname, '..', 'exampleData', filename);

        //fs.readFileSync() เพื่ออ่านข้อมูลจากไฟล์ JSON ที่ระบุ โดยจะรับเส้นทางของไฟล์และรูปแบบการอ่าน (ในที่นี้คือ 'utf-8' เพื่อให้อ่านเป็นข้อความ) และจะคืนค่าข้อมูลที่อ่านมาในรูปแบบของสตริง
        const data = fs.readFileSync(filePath, 'utf-8');

        return JSON.parse(data);//JSON.parse() เพื่อแปลงข้อมูลที่อ่านมาในรูปแบบของสตริงให้เป็นวัตถุ JavaScript ที่สามารถนำไปใช้งานได้ในระบบ  

    } catch (err) {

        console.error(`Error reading seed data from file ${filename}:`, err);
        return null;
    };
};

//สร้างฟังก์ชัน seedDataControl เพื่อควบคุมการทำงานของ Seed Data ในระบบ โดยจะมีการตรวจสอบว่ามีข้อมูลที่ถูกนำเข้ามาในระบบหรือไม่ และถ้ามีข้อมูลอยู่แล้วจะข้ามกระบวนการ Seed Data ไปเลย 
//แต่ถ้าไม่มีข้อมูลจะทำการอ่านข้อมูลจากไฟล์ JSON และนำเข้าข้อมูลเหล่านั้นเข้าสู่ระบบผ่านโมเดลที่กำหนดไว้
async function seedDataControl(){

    try{

        //1#
        //ตรวจสอบข้อมูลในแต่ละตาราง เพื่อ Seed เฉพาะส่วนที่ยังไม่มีข้อมูล
        console.log('Starting seed data control...');
        const existingBrands = await dataModel.Brand.count();
        const existingRoles = await dataModel.Role.count();
        const existingProducts = await dataModel.Product.count();

        //2#
        //ถ้าไม่มีข้อมูลจะทำการอ่านข้อมูลจากไฟล์ JSON และนำเข้าข้อมูลเหล่านั้นเข้าสู่ระบบผ่านโมเดลที่กำหนดไว้ โดยจะใช้ฟังก์ชัน readSeedData
        //เพื่ออ่านข้อมูลจากไฟล์ JSON และใช้ฟังก์ชัน bulkCreate ของโมเดลเพื่อเพิ่มข้อมูลเข้าสู่ฐานข้อมูลในรูปแบบของหลายรายการพร้อมกัน
        const productData = readSeedData('productData.json');
        const brandData = readSeedData('brandData.json');
        const roleData = readSeedData('roleData.json');
        const adminData = readSeedData('adminData.json');

        const preparedAdminData = (adminData || []).map((adminUser) => {
            const { saltPassword, encryptedPassword } = authControl.generatePassword(adminUser.Password);
            return {
                Id: adminUser.Id,
                FirstName: adminUser.FirstName,
                LastName: adminUser.LastName,
                Email: adminUser.Email,
                Address: adminUser.Address,
                PhoneNumber: adminUser.PhoneNumber,
                encryptedPassword: encryptedPassword,
                salt: saltPassword,
                RoleId: adminUser.RoleId
            };
        });

        //3#
        //การใช้ฟังก์ชัน bulkCreate ของโมเดลเพื่อเพิ่มข้อมูลเข้าสู่ฐานข้อมูลในรูปแบบของหลายรายการพร้อมกัน โดยจะใช้ข้อมูลที่อ่านมาจากไฟล์ JSON เพื่อเพิ่มข้อมูลเข้าสู่ระบบ
        console.log('Seeding data...');
        if(existingBrands === 0 && brandData){
            await dataModel.Brand.bulkCreate(brandData);
        }

        if(existingRoles === 0 && roleData){
            await dataModel.Role.bulkCreate(roleData);
        }

        if(existingProducts === 0 && productData){
            await dataModel.Product.bulkCreate(productData);
        }

        if(preparedAdminData.length > 0){
            const usersToCreate = [];

            for(const adminUser of preparedAdminData){
                const existingAdmin = await dataModel.User.findOne({ where: { Email: adminUser.Email } });
                if(!existingAdmin){
                    usersToCreate.push(adminUser);
                }
            }

            if(usersToCreate.length > 0){
                await dataModel.User.bulkCreate(usersToCreate);
            }
        }

        console.log('Seed data control completed successfully.');
        console.log(`${productData ? productData.length : 0} products, ${brandData ? brandData.length : 0} brands, ${roleData ? roleData.length : 0} roles, and ${preparedAdminData.length} users prepared for seeding.`);

    }catch (err) {

        console.error('Error during seed data control:', err);
        throw err;
    };
};

//สร้างฟังก์ชัน resetDatabase เพื่อรีเซ็ตฐานข้อมูล โดยจะใช้ฟังก์ชัน sync ของ Sequelize เพื่อทำการรีเซ็ตฐานข้อมูลทั้งหมด 
//โดยจะใช้ตัวเลือก force: true เพื่อบังคับให้รีเซ็ตฐานข้อมูลทั้งหมดและสร้างตารางใหม่ตามโมเดลที่กำหนดไว้
async function resetDatabase(){
    
    try{

        console.log('Resetting database...');
        await dataModel.sequelize.sync({ force: true });

        console.log('Database reset completed successfully.');

    }catch (err) {

        console.error('Error during database reset:', err);
        throw err;
    };
};

module.exports = { seedDataControl, resetDatabase };