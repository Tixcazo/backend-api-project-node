module.exports = ( sequelize, Datatypes ) => {
    const CartItem = sequelize.define('CartItem', {

        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        Quantity:{
            type: Datatypes.INTEGER,
            allowNull: false
        }
    },{ timestamps: true });

    //ความสัมพันธ์ระหว่าง CartItem กับ Cart และ Product
    CartItem.associate = (models) => {
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ CartItem จะมีความสัมพันธ์กับ Cart 
        //ซึ่งหมายความว่าแต่ละ CartItem จะมี Cart เดียว แต่ Cart สามารถมีหลาย CartItem ได้
        CartItem.belongsTo(models.Cart);
        //belongsTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ CartItem จะมีความสัมพันธ์กับ Product 
        //ซึ่งหมายความว่าแต่ละ CartItem จะมี Product เดียว แต่ Product สามารถมีหลาย CartItem ได้
        CartItem.belongsTo(models.Product);
    };

    return CartItem;
};