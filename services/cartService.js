const { sequelize, Cart, CartItem, Product, User, Order, OrderItem } = require('../models');
const { generateOrderNumber } = require('../middleware/helpers');


//คลาส CartService ที่จัดการกับการทำงานของตะกร้าสินค้า คลาสนี้มีเมธอดต่างๆ ที่ใช้ในการจัดการกับตะกร้าสินค้า 
//เช่น createCart, getAllCarts, getUserCart, addProductsToCart, updateCartItem, clearCart, removeCartItem, calculateCartTotal, validateCartItems และ checkOutCart
class CartService {
    async createCart(UserId) {
        try {
            const cart = await Cart.create({ UserId });

            if (!cart) {
                throw new Error('Failed to create cart');
            }

            return cart;

        } catch (error) {
            console.error('Error creating cart:', error);
            throw error;
        }
    }

    //เมธอด getAllCarts ใช้ในการดึงข้อมูลตะกร้าสินค้าทั้งหมดจากฐานข้อมูล โดยรวมข้อมูลของผู้ใช้และสินค้าที่อยู่ในตะกร้า
    //โดยจะ include[] ข้อมูลของ User model และ CartItem model ซึ่งใน CartItem model จะ include ข้อมูลของ Product model ด้วย
    async getAllCarts() {
        try {
            const carts = await Cart.findAll({
                include: [
                    {
                        model: User,
                        attributes: ['Id', 'FirstName', 'LastName', 'Email']
                    },
                    {
                        model: CartItem,
                        include: [{
                            model: Product,
                            attributes: ['Id', 'Name', 'Description', 'Quantity', 'Price']
                        }]
                    }
                ]
            });

            //เราจะ return ข้อมูลด้วยรูปแบบที่กำหนด โดยจะ map ข้อมูลของแต่ละตะกร้าให้มีโครงสร้างที่ต้องการ ซึ่งจะรวมข้อมูลของผู้ใช้และสินค้าที่อยู่ในตะกร้าไว้ด้วยกัน
            return carts.map((cart) => ({
                Id: cart.Id,
                User: cart.User ? {
                    Id: cart.User.Id,
                    Name: `${cart.User.FirstName} ${cart.User.LastName}`.trim(),
                    Email: cart.User.Email
                } : null,
                Items: cart.CartItems ? cart.CartItems.map((item) => ({
                    Id: item.Id,
                    ProductId: item.ProductId,
                    Quantity: item.Quantity,
                    Product: item.Product ? {
                        Id: item.Product.Id,
                        Name: item.Product.Name,
                        Description: item.Product.Description,
                        Quantity: item.Product.Quantity,
                        Price: item.Product.Price
                    } : null
                })) : []
            }));

        } catch (error) {
            console.error('Error fetching carts:', error);
            throw error;
        }
    }

    //เมธอด getUserCart ใช้ในการดึงข้อมูลตะกร้าสินค้าของผู้ใช้ที่ระบุ โดยจะรับ UserId เป็นพารามิเตอร์ และจะรวมข้อมูลของสินค้าที่อยู่ในตะกร้าไว้ด้วยกัน
    async getUserCart(UserId) {
        try {
            if (!UserId) {
                throw new Error('UserId is required');
            }

            const user = await User.findByPk(UserId);

            if (!user) {
                throw new Error('User not found');
            }

            let userCart = await Cart.findOne({
                where: { UserId },
                include: [{
                    model: CartItem,
                    include: [{
                        model: Product,
                        attributes: ['Id', 'Name', 'Description', 'Quantity', 'Price']
                    }]
                }]
            });

            if (!userCart) {
                userCart = await this.createCart(UserId);
            }

            return {
                Id: userCart.Id,
                UserId,
                Items: userCart.CartItems ? userCart.CartItems.map((item) => ({
                    Id: item.Id,
                    ProductId: item.ProductId,
                    Quantity: item.Quantity,
                    Product: item.Product ? {
                        Id: item.Product.Id,
                        Name: item.Product.Name,
                        Description: item.Product.Description,
                        Quantity: item.Product.Quantity,
                        Price: item.Product.Price
                    } : null
                })) : []
            };

        } catch (error) {
            console.error('Error fetching cart for user:', error);
            throw error;
        }
    }

    //เมธอด getCartById ใช้ในการดึงข้อมูลตะกร้าสินค้าตาม Id ของตะกร้า โดยจะรับ cartItemId เป็นพารามิเตอร์ และสามารถระบุ UserId เพื่อให้แน่ใจว่าตะกร้าที่ดึงมานั้นเป็นของผู้ใช้ที่ระบุ
    async getCartById(cartItemId, UserId = null) {
        try {
            const cartItem = await CartItem.findOne({
                where: { Id: cartItemId },
                include: [
                    {
                        model: Product,
                        attributes: ['Id', 'Name', 'Description', 'Quantity', 'Price']
                    },
                    {
                        model: Cart,
                        attributes: ['Id', 'UserId'],
                        ...(UserId ? { where: { UserId } } : {})
                    }
                ]
            });

            if (!cartItem) {
                return null;
            }

            return {
                Id: cartItem.Id,
                CartId: cartItem.CartId,
                ProductId: cartItem.ProductId,
                Quantity: cartItem.Quantity,
                UserId: cartItem.Cart ? cartItem.Cart.UserId : null,
                Product: cartItem.Product ? {
                    Id: cartItem.Product.Id,
                    Name: cartItem.Product.Name,
                    Description: cartItem.Product.Description,
                    Quantity: cartItem.Product.Quantity,
                    Price: cartItem.Product.Price
                } : null
            };

        } catch (error) {
            console.error('Error fetching cart item:', error);
            throw error;
        }
    }

    //เมธอด addProductsToCart ใช้ในการเพิ่มสินค้าลงในตะกร้าสินค้า โดยจะรับ CartId, ProductId และ Quantity เป็นพารามิเตอร์ และจะตรวจสอบว่ามีสินค้าที่ต้องการเพิ่มอยู่ในสต็อกหรือไม่ 
    //หากมีสินค้ามากกว่าที่ต้องการจะเพิ่ม จะทำการอัปเดตจำนวนสินค้าในตะกร้า หรือสร้างรายการใหม่ในตะกร้าหากยังไม่มีรายการนั้นอยู่
    async addProductsToCart(CartId, ProductId, Quantity) {
        try {
            const product = await Product.findByPk(ProductId);

            if (!product) {
                throw new Error('Product not found');
            }

            if (Quantity > product.Quantity) {
                throw new Error(`Only ${product.Quantity} items available in stock`);
            }

            const cartItem = await CartItem.findOne({
                where: { CartId, ProductId },
                include: [Product]
            });

            let result;

            if (cartItem) {
                const newQuantity = cartItem.Quantity + Quantity;

                if (newQuantity > product.Quantity) {
                    throw new Error(`Only ${product.Quantity} items available in stock`);
                }

                result = await cartItem.update({ Quantity: newQuantity });
            } else {
                result = await CartItem.create({ CartId, ProductId, Quantity });
            }

            return {
                Id: result.Id,
                Quantity: result.Quantity,
                Product: {
                    Id: product.Id,
                    Name: product.Name,
                    Price: product.Price
                }
            };

        } catch (error) {
            console.error('Error adding product to cart:', error);
            throw error;
        }
    }

    //เมธอด updateCartItem ใช้ในการอัปเดตจำนวนสินค้าที่อยู่ในตะกร้าสินค้า โดยจะรับ cartItemId และ Quantity เป็นพารามิเตอร์ และจะตรวจสอบว่ามีสินค้าที่ต้องการอัปเดตอยู่ในสต็อกหรือไม่
    //หากมีสินค้ามากกว่าที่ต้องการจะอัปเดต จะทำการอัปเดตจำนวนสินค้าในตะกร้า หรือหากไม่มีรายการนั้นอยู่ในตะกร้า จะทำการสร้างรายการใหม่ในตะกร้า
    async updateCartItem(cartItemId, Quantity) {
        try {
            const cartItem = await CartItem.findByPk(cartItemId, {
                include: [Product]
            });

            if (!cartItem) {
                throw new Error('Cart item not found');
            }

            if (cartItem.Product.Quantity < Quantity) {
                throw new Error(`Only ${cartItem.Product.Quantity} items available in stock`);
            }

            const updatedCart = await cartItem.update({ Quantity });

            return {
                Id: updatedCart.Id,
                Quantity: updatedCart.Quantity,
                Product: {
                    Id: cartItem.Product.Id,
                    Name: cartItem.Product.Name,
                    Price: cartItem.Product.Price
                }
            };

        } catch (error) {
            console.error('Error updating cart item:', error);
            throw error;
        }
    }

    //เมธอด clearCart ใช้ในการล้างตะกร้าสินค้าของผู้ใช้ที่ระบุ โดยจะรับ CartId เป็นพารามิเตอร์ และสามารถระบุ transaction เพื่อใช้ในการทำงานแบบ transaction ได้
    //เมธอดนี้จะทำการลบรายการสินค้าทั้งหมดที่อยู่ในตะกร้าที่ระบุ โดยใช้ CartId เป็นเงื่อนไขในการลบข้อมูลจากตาราง CartItem
    async clearCart(CartId, transaction = null) {
        try {
            await CartItem.destroy({ where: { CartId }, transaction });
            return true;

        } catch (error) {
            console.error('Error clearing cart:', error);
            throw error;
        }
    }

    //เมธอด removeCartItem ใช้ในการลบรายการสินค้าที่อยู่ในตะกร้าสินค้า โดยจะรับ cartItemId เป็นพารามิเตอร์ 
    //และจะทำการลบรายการสินค้าที่มี Id ตรงกับ cartItemId จากตาราง CartItem
    async removeCartItem(cartItemId) {
        try {
            const cartItem = await CartItem.destroy({ where: { Id: cartItemId } });

            if (!cartItem) {
                throw new Error('Cart item not found');
            }

            return cartItem;

        } catch (error) {
            console.error('Error removing cart item:', error);
            throw error;
        }
    }

    //เมธอด calculateCartTotal ใช้ในการคำนวณราคารวมของสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่ระบุ โดยจะรับ UserId เป็นพารามิเตอร์ และจะรวมข้อมูลของผู้ใช้และราคารวมของสินค้าที่อยู่ในตะกร้าไว้ด้วยกัน
    //เมธอดนี้จะดึงข้อมูลตะกร้าสินค้าของผู้ใช้ที่ระบุ และคำนวณราคารวมของสินค้าที่อยู่ในตะกร้า โดยจะนำราคาของแต่ละสินค้ามาคูณกับจำนวนที่อยู่ในตะกร้า และรวมกันเป็นราคารวมทั้งหมด
    async calculateCartTotal(UserId) {
        try {
            const user = await User.findByPk(UserId);

            if (!user) {
                throw new Error('User not found');
            }

            const cart = await this.getUserCart(UserId);

            if (!cart.Items.length) {
                throw new Error('Cart is empty');
            }

            const totalPrice = cart.Items.reduce((total, item) => {
                return total + (item.Quantity * Number(item.Product?.Price || 0));
            }, 0);

            return {
                User: {
                    Id: user.Id,
                    Name: `${user.FirstName} ${user.LastName}`.trim()
                },
                TotalPrice: Number(totalPrice.toFixed(2))
            };

        } catch (error) {
            console.error('Error calculating cart total:', error);
            throw error;
        }
    }

    //เมธอด validateCartItems ใช้ในการตรวจสอบความถูกต้องของรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่ระบุ โดยจะรับ CartId เป็นพารามิเตอร์ และจะรวมข้อมูลของสินค้าที่อยู่ในตะกร้าไว้ด้วยกัน
    //เมธอดนี้จะดึงข้อมูลรายการสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่ระบุ และตรวจสอบว่ามีสินค้าที่ต้องการเพิ่มอยู่ในสต็อกหรือไม่ โดยจะเปรียบเทียบจำนวนที่อยู่ในตะกร้ากับจำนวนที่มีอยู่ในสต็อกของสินค้า หากมีสินค้าที่ต้องการเพิ่มมากกว่าที่มีอยู่ในสต็อก 
    //จะทำการเก็บข้อมูลของสินค้านั้นไว้ใน invalidItems และ return ผลลัพธ์ที่บอกว่าเป็น valid หรือไม่ และรายการสินค้าที่ไม่ถูกต้อง
    async validateCartItems(CartId) {
        try {
            const cartItems = await CartItem.findAll({
                where: { CartId },
                include: [{
                    model: Product,
                    attributes: ['Id', 'Name', 'Price', 'Quantity']
                }]
            });

            if (!cartItems.length) {
                throw new Error('Cart is empty');
            }

            const invalidItems = cartItems
                .filter((item) => item.Product.Quantity < item.Quantity)
                .map((item) => ({
                    ProductId: item.Product.Id,
                    ProductName: item.Product.Name,
                    AvailableQuantity: item.Product.Quantity,
                    RequestedQuantity: item.Quantity
                }));

            return {
                isValid: invalidItems.length === 0,
                invalidItems
            };

        } catch (error) {
            console.error('Error validating cart items:', error);
            throw error;
        }
    }

    //เมธอด checkOutCart ใช้ในการดำเนินการชำระเงินสำหรับสินค้าที่อยู่ในตะกร้าสินค้าของผู้ใช้ที่ระบุ โดยจะรับ UserId เป็นพารามิเตอร์ และจะรวมข้อมูลของผู้ใช้และราคารวมของสินค้าที่อยู่ในตะกร้าไว้ด้วยกัน
    //เมธอดนี้จะทำการสร้างคำสั่งซื้อใหม่ในตาราง Order โดยจะใช้ข้อมูลของผู้ใช้และราคารวมของสินค้าที่อยู่ในตะกร้า และจะสร้างรายการสินค้าที่อยู่ในคำสั่งซื้อในตาราง 
    //OrderItem โดยจะใช้ข้อมูลของสินค้าและจำนวนที่อยู่ในตะกร้า และจะทำการล้างตะกร้าสินค้าหลังจากดำเนินการชำระเงินเสร็จสิ้น
    async checkOutCart(UserId) {
        const transaction = await sequelize.transaction();

        try {
            const cart = await this.getUserCart(UserId);

            if (!cart.Items.length) {
                throw new Error('Cart is empty');
            }

            const user = await User.findByPk(UserId);

            if (!user) {
                throw new Error('User not found');
            }

            const { TotalPrice } = await this.calculateCartTotal(UserId);

            //เราจะคำนวณจำนวนสินค้าทั้งหมดที่อยู่ในตะกร้าโดยการใช้ reduce เพื่อรวมจำนวนของแต่ละรายการสินค้าในตะกร้าเข้าด้วยกัน และเก็บผลลัพธ์ไว้ในตัวแปร totalItems
            //โดยจะนำจำนวนของแต่ละรายการสินค้าในตะกร้ามาคูณกับจำนวนที่อยู่ในตะกร้า และรวมกันเป็นราคารวมทั้งหมด จากนั้นเราจะใช้ข้อมูลนี้ในการสร้างคำสั่งซื้อใหม่ในตาราง Order และรายการสินค้าที่อยู่ในคำสั่งซื้อในตาราง OrderItem
            const totalItems = cart.Items.reduce((total, item) => total + item.Quantity, 0);

            const order = await Order.create({
                Order_Number: generateOrderNumber(),
                UserId,
                Status: 'In Progress',
                Total_Amount: TotalPrice
            }, { transaction });

            const orderItems = await Promise.all(cart.Items.map(async (item) => {
                const product = await Product.findByPk(item.ProductId, { transaction });

                if (!product) {
                    throw new Error(`Product with ID ${item.ProductId} not found`);
                }

                if (product.Quantity < item.Quantity) {
                    throw new Error(`Only ${product.Quantity} items available in stock for product ${product.Name}`);
                }

                //เมื่อสร้างรายการสินค้าที่อยู่ในคำสั่งซื้อในตาราง OrderItem แล้ว เราจะทำการอัปเดตจำนวนสินค้าที่มีอยู่ในสต็อกของสินค้าโดยการนำจำนวนที่อยู่ในตะกร้ามาลบกับจำนวนที่มีอยู่ในสต็อก 
                //และจะทำการล้างตะกร้าสินค้าหลังจากดำเนินการชำระเงินเสร็จสิ้น
                await OrderItem.create({
                    OrderId: order.Id,
                    ProductId: product.Id,
                    Quantity: item.Quantity,
                    Price: product.Price
                }, { transaction });

                await product.update({
                    Quantity: product.Quantity - item.Quantity
                }, { transaction });

                return {
                    ProductId: product.Id,
                    ProductName: product.Name,
                    Quantity: item.Quantity,
                    Price: product.Price
                };
            }));

            await this.clearCart(cart.Id, transaction);
            await transaction.commit();

            return {
                OrderId: order.Id,
                OrderNumber: order.Order_Number,
                TotalPrice,
                TotalItems: totalItems,
                Items: orderItems
            };

        } catch (error) {
            await transaction.rollback();
            console.error('Error during checkout:', error);
            throw error;
        }
    }
}

module.exports = new CartService();