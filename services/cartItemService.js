const { CartItem, Product } = require('../models');


//CartItemService เป็นคลาสที่มีฟังก์ชันต่างๆ ที่ใช้ในการจัดการข้อมูลรายการสินค้าในตะกร้าสินค้า
//การที่เราใช้ class ทำให้เราสามารถสร้างอินสแตนซ์ของ CartItemService และเรียกใช้ฟังก์ชันต่างๆ ได้อย่างง่ายดาย
class CartItemService{

    //ฟังก์ชัน createCartItem ใช้สำหรับสร้างรายการสินค้าในตะกร้าสินค้า โดยรับ cartId, productId และ Quantity เป็นพารามิเตอร์ และใช้เมธอด create ของ Sequelize เพื่อเพิ่มข้อมูลลงในตาราง CartItem
    //ในฟังก์ชันนี้จะมีการตรวจสอบว่ามีรายการสินค้าในตะกร้าที่มี cartId และ productId ตรงกับพารามิเตอร์ที่ส่งเข้ามาหรือไม่ ถ้ามีอยู่แล้วจะทำการอัปเดตจำนวนสินค้าโดยการเพิ่ม Quantity 
    //ที่ส่งเข้ามาเข้าไปในจำนวนสินค้าที่มีอยู่เดิม แต่ถ้าไม่มีรายการสินค้านั้นอยู่ในตะกร้าจะทำการสร้างรายการสินค้าใหม่ในตะกร้าโดยใช้เมธอด create ของ Sequelize
    async createCartItem(cartId, productId, Quantity){
        
        try{
            let cartItem = await CartItem.create({
                where: { cartId, productId }
            });

            if(cartItem){
                return await cartItem.update({
                    Quantity: cartItem.Quantity + Quantity
                });
            };

            return await CartItem.create({
                cartId,
                productId,
                Quantity
            });

        }catch(error){
            console.error('Error creating cart item:', error);
            throw error;
        };
    };

    //ฟังก์ชัน getCartItems ใช้สำหรับดึงข้อมูลรายการสินค้าในตะกร้าสินค้าทั้งหมด โดยรับ cartId เป็นพารามิเตอร์ และใช้เมธอด findAll ของ Sequelize 
    //เพื่อค้นหาข้อมูลในตาราง CartItem ที่มี cartId ตรงกับพารามิเตอร์ที่ส่งเข้ามา
    //และกำหนดให้รวมข้อมูลของ Product ด้วยเพื่อให้สามารถเข้าถึงรายละเอียดของสินค้าในแต่ละรายการได้
    async getCartItems(cartId){

        try{
            return await CartItem.findAll({
                where: { cartId },
                include: [{
                    model: Product,
                    attributes: ['Id', 'Name', 'Description', 'quantity', 'Price']
                }]
            });

        }catch(error){
            console.error('Error fetching cart items:', error);
            throw error;
        };
    };

    //ฟังก์ชัน updateCartItem ใช้สำหรับอัปเดตข้อมูลรายการสินค้าในตะกร้าสินค้า โดยรับ cartItemId และ Quantity เป็นพารามิเตอร์ และใช้เมธอด findByPk ของ Sequelize 
    //เพื่อค้นหารายการสินค้าในตาราง CartItem ที่มี ID ตรงกับ cartItemId ที่ส่งเข้ามา
    //ถ้าพบรายการสินค้านั้นจะทำการอัปเดตจำนวนสินค้าโดยใช้เมธอด update ของ Sequelize เพื่อแก้ไขข้อมูลในตาราง CartItem
    async updateCartItem(cartItemId, Quantity){

        try{
            const cartItem = await CartItem.findByPk(cartItemId);
            if(!cartItem){
                throw new Error('Cart item not found');
            }

            return await cartItem.update({ Quantity });

        }catch(error){
            console.error('Error updating cart item:', error);
            throw error;
        };
    };

    //ฟังก์ชัน deleteCartItem ใช้สำหรับลบรายการสินค้าในตะกร้าสินค้า โดยรับ cartId เป็นพารามิเตอร์ และใช้เมธอด findByPk ของ Sequelize 
    //เพื่อค้นหารายการสินค้าในตาราง CartItem ที่มี ID ตรงกับ cartId ที่ส่งเข้ามา
    //ถ้าพบรายการสินค้านั้นจะทำการลบข้อมูลโดยใช้เมธอด destroy ของ Sequelize เพื่อทำการลบข้อมูลจากตาราง CartItem
    async deleteCartItem(cartId){

        try{
            const cartItem = await CartItem.findByPk(cartId);
            if(!cartItem){
                throw new Error('Cart item not found');
            }

            return await cartItem.destroy();

        }catch(error){
            console.error('Error deleting cart item:', error);
            throw error;
        };
    };

};

//ถ้าเราใช้ module.exports = CartItemService; เราจะต้องสร้างอินสแตนซ์ของ CartItemService ในไฟล์อื่นๆ ที่ต้องการใช้งาน 
//แต่ถ้าเราใช้ module.exports = new CartItemService(); เราจะสามารถเรียกใช้ฟังก์ชันต่างๆ ของ CartItemService ได้โดยตรงโดยไม่ต้องสร้างอินสแตนซ์ใหม่ทุกครั้งที่ต้องการใช้งาน
module.exports = new CartItemService();