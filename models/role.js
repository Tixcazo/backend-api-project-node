//Role Model สำหรับเก็บข้อมูลบทบาทของผู้ใช้ในระบบ

module.exports = ( sequelize, Datatypes ) => {
    const Role = sequelize.define('Role', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        Name:{
            type: Datatypes.STRING,
            allowNull: false,
            unique: true
        }

    },{ timestamps: false });

    //ความสัมพันธ์ระหว่าง Role กับ User
    //associate เป็นฟังก์ชันที่ใช้กำหนดความสัมพันธ์ระหว่างโมเดลต่างๆ ใน Sequelize
    Role.associate = (models) => {
        //hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ Role จะมีความสัมพันธ์กับ User ซึ่งหมายความว่าแต่ละ Role สามารถมีหลาย User ได้ แต่ User จะมี Role เดียว
        Role.hasMany(models.User);
    };

    return Role;
};