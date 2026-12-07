import { Request, Response } from "express";
import { v2 as cloudinary } from "cloudinary";
import Product from "../models/Product.js";
import { createNotification } from "./notificationController.js";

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

// Update Product : /api/product/update
export const updateProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const productData =
            typeof req.body.productData === "string"
                ? JSON.parse(req.body.productData)
                : req.body.productData || req.body;

        const id = req.body.id || productData.id || productData._id;

        if (!id) {
            res.json({ success: false, message: 'Product ID is required' });
            return;
        }

        const existing = await Product.findById(id);
        if (!existing) {
            res.json({ success: false, message: 'Product not found' });
            return;
        }

        const images = (req.files as Express.Multer.File[]) || [];

        const imagesUrl = await Promise.all(
            images.map(async (item) => {
                const result = await cloudinary.uploader.upload(item.path, { resource_type: 'image' });
                return result.secure_url;
            })
        );

        const price = productData.price !== undefined ? Number(productData.price) : existing.price;
        const originalPrice =
            productData.originalPrice !== undefined
                ? Number(productData.originalPrice || 0)
                : existing.originalPrice;
        const stock = productData.stock !== undefined ? Number(productData.stock) : existing.stock;
        const inStock = productData.inStock !== undefined ? Boolean(productData.inStock) : stock > 0;
        const discount =
            productData.discount !== undefined
                ? Number(productData.discount)
                : originalPrice > price
                    ? Math.round(((originalPrice - price) / originalPrice) * 100)
                    : 0;

        const updatedProduct = await Product.findByIdAndUpdate(
            id,
            {
                name: productData.name ?? existing.name,
                description: productData.description ?? existing.description,
                category: productData.category ?? existing.category,
                unit: productData.unit ?? existing.unit,
                price,
                originalPrice,
                stock,
                inStock,
                isOrganic:
                    productData.isOrganic !== undefined
                        ? Boolean(productData.isOrganic)
                        : existing.isOrganic,
                discount,
                image: imagesUrl[0] || productData.image || existing.image,
            },
            { new: true }
        );

        res.json({ success: true, message: 'Product Updated', product: updatedProduct });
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

        const updated = await Product.findByIdAndUpdate(id, updateData, { new: true });
        if (updated && (!updated.inStock || updated.stock <= 0)) {
            await createNotification({
                recipientRole: "seller",
                recipientId: "broadcast",
                title: "Product Out of Stock",
                message: `${updated.name} is now marked out of stock.`,
                type: "product",
                link: "/seller/products",
            });
        }
        res.json({ success: true, message: 'Stock Updated' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};

// Delete Product : /api/product/delete
export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
    try {
        const id = req.body?.id || req.params?.id;
        if (!id) {
            res.json({ success: false, message: 'Product ID is required' });
            return;
        }

        const deleted = await Product.findByIdAndDelete(id);
        if (!deleted) {
            res.json({ success: false, message: 'Product not found' });
            return;
        }

        res.json({ success: true, message: 'Product Deleted' });
    } catch (error) {
        const message = error instanceof Error ? error.message : 'Something went wrong';
        console.log(message);
        res.json({ success: false, message });
    }
};
