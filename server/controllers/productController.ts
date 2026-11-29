import { Request, Response } from "express";
import { v2 as cloudinary } from "cloudinary";
import Product from "../models/Product.js";

// Add Product : /api/product/add
export const addProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const productData = JSON.parse(req.body.productData);

        const images = (req.files as Express.Multer.File[]) || [];

        const imagesUrl = await Promise.all(
            images.map(async (item) => {
                const result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url;
            })
        );

        const price = Number(productData.price);
        const originalPrice = Number(productData.originalPrice || 0);
        const stock = Number(productData.stock ?? 0);
        const discount =
            productData.discount !== undefined
                ? Number(productData.discount)
                : originalPrice > price
                    ? Math.round(((originalPrice - price) / originalPrice) * 100)
                    : 0;

        await Product.create({
            ...productData,
            price,
            originalPrice,
            stock,
            inStock: productData.inStock !== undefined ? Boolean(productData.inStock) : stock > 0,
            discount,
            image: imagesUrl[0] || productData.image || '',
        });

        res.json({ success: true, message: 'Product Added' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Get Product : /api/product/list
export const productList = async (_req: Request, res: Response): Promise<void> => {
    try {
        const products = await Product.find({});
        res.json({ success: true, products });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Get single Product : /api/product/id
export const productById = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.body?.id || req.query?.id;
        const product = await Product.findById(id);
        res.json({ success: true, product });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Change Product inStock : /api/product/stock
export const changeStock = async (req: Request, res: Response): Promise<void> => {
    try {
        const { id, inStock, stock } = req.body;
        const updateData: { inStock?: boolean; stock?: number } = {};

        if (stock !== undefined) {
            updateData.stock = Number(stock);
            updateData.inStock = inStock !== undefined ? Boolean(inStock) : Number(stock) > 0;
        } else {
            updateData.inStock = Boolean(inStock);
            if (inStock === false) {
                updateData.stock = 0;
            } else {
                const existing = await Product.findById(id);
                if (existing && existing.stock <= 0) {
                    updateData.stock = 1;
                }
            }
        }

        await Product.findByIdAndUpdate(id, updateData);
        res.json({ success: true, message: 'Stock Updated' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
