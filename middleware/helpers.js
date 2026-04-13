
// เราใช้ uuid เพื่อสร้าง order number ที่ไม่ซ้ำกันและมีความยาวที่กำหนด
const { v4: uuidv4 } = require('uuid');

//1# ฟังก์ชันนี้จะสุ่มเปลี่ยนตัวอักษรใน UUID ให้เป็นตัวพิมพ์ใหญ่หรือตัวพิมพ์เล็ก
function randomizeCase(char){

    //เราใช้ Math.random() เพื่อสุ่มค่าระหว่าง 0 ถึง 1 ถ้าค่ามากกว่า 0.5 จะเปลี่ยนเป็นตัวพิมพ์ใหญ่ ถ้าน้อยกว่าหรือเท่ากับ 0.5 จะเปลี่ยนเป็นตัวพิมพ์เล็ก
    return Math.random() > 0.5 ? char.toUpperCase() : char.toLowerCase();
};

//2# ฟังก์ชันนี้จะสร้าง order number โดยใช้ UUID ที่ถูกสุ่มเปลี่ยนตัวอักษรและตัดให้เหลือ 8 ตัว
function generateOrderNumber(){

    //เราสร้าง UUID ใหม่และลบเครื่องหมายขีดกลางออก จากนั้นตัดให้เหลือแค่ 8 ตัวอักษรแรก
    const uuid = uuidv4().replace(/-/g, '').substring(0, 8);

    //เราสุ่มเปลี่ยนตัวอักษรใน UUID ให้เป็นตัวพิมพ์ใหญ่หรือตัวพิมพ์เล็ก จากฟังก์ชัน randomizeCase และรวมกันเป็นสตริงใหม่
    const randomizedUuid = uuid.split('').map(randomizeCase).join('');

    return randomizedUuid;
}

module.exports = { generateOrderNumber };