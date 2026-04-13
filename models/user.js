//User Model สำหรับเก็บข้อมูลผู้ใช้ในระบบ

module.exports = ( sequelize, Datatypes ) => {
    const User = sequelize.define('User', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },

        FirstName:{
            type: Datatypes.STRING,
            allowNull: false
        },

        LastName:{
            type: Datatypes.STRING,
            allowNull: false
        },

        Email:{
            type: Datatypes.STRING,
            allowNull: false,
            unique: true
        },

        Address:{
            type: Datatypes.STRING,
            allowNull: false
        },

        PhoneNumber:{
            type: Datatypes.STRING,
            allowNull: false
        },

        encryptedPassword:{
            type: Datatypes.BLOB,
            allowNull: false
        },

        salt:{
            type: Datatypes.BLOB,
            allowNull: false
        }

    },{ timestamps: true });

        //ความสัมพันธ์ระหว่าง User กับ Role และ Order
        //associate เป็นฟังก์ชันที่ใช้กำหนดความสัมพันธ์ระหว่างโมเดลต่างๆ ใน Sequelize
        User.associate = (models) => {
            //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ User จะมีความสัมพันธ์กับ Role 
            //ซึ่งหมายความว่าแต่ละ User จะมี Role เดียว แต่ Role สามารถมีหลาย User ได้
            User.belongsTo(models.Role);
            // hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ User จะมีความสัมพันธ์กับ Order ซึ่งหมายความว่าแต่ละ User สามารถมีหลาย Order ได้ แต่ Order จะมี User เดียว
            User.hasMany(models.Order);
        };

    return User;
};