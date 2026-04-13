module.exports = ( sequelize, Datatypes ) => {
    const Cart = sequelize.define('Cart', {
        
        Id:{
            type: Datatypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
         }
    },{ timestamps: true });

    //ความสัมพันธ์ระหว่าง Cart กับ User และ CartItem
    Cart.associate = (models) => {
        //belongTo ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหนึ่ง (one-to-one) หรือหลายต่อหนึ่ง (many-to-one) โดยในที่นี้ Cart จะมีความสัมพันธ์กับ User 
        //ซึ่งหมายความว่าแต่ละ Cart จะมี User เดียว แต่ User สามารถมีหลาย Cart ได้
        Cart.belongsTo(models.User);
        //hasMany ใช้สำหรับกำหนดความสัมพันธ์แบบหนึ่งต่อหลาย (one-to-many) โดยในที่นี้ Cart จะมีความสัมพันธ์กับ CartItem 
        //ซึ่งหมายความว่าแต่ละ Cart สามารถมีหลาย CartItem ได้ แต่ CartItem จะมีเพียง Cart เดียว
        Cart.hasMany(models.CartItem);
    };
    
    return Cart;
};