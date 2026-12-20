import { useEffect, useState } from 'react';
import { collection, doc, onSnapshot } from 'firebase/firestore';
import { normalizeProduct, type Product, type ProductListItem } from '@/api/ecommerce-api';
import { db } from '@/lib/firebase';

export function useLiveProducts(initialProducts: ProductListItem[]): ProductListItem[] {
    const [products, setProducts] = useState<ProductListItem[]>(initialProducts);
    useEffect(() => setProducts(initialProducts), [initialProducts]);
    useEffect(() => onSnapshot(collection(db, 'products'), snapshot => {
        setProducts(snapshot.docs.map(item => normalizeProduct(item.id, item.data())));
    }, error => {
        console.error('No se pudo actualizar el catálogo en tiempo real:', error);
    }), []);
    return products;
}

export function useLiveProduct(initialProduct: Product): Product {
    const [product, setProduct] = useState(initialProduct);
    useEffect(() => setProduct(initialProduct), [initialProduct]);
    useEffect(() => onSnapshot(doc(db, 'products', initialProduct.id), snapshot => {
        if (snapshot.exists()) setProduct(normalizeProduct(snapshot.id, snapshot.data()));
    }, error => {
        console.error(`No se pudo actualizar el producto ${initialProduct.id}:`, error);
    }), [initialProduct.id]);
    return product;
}
