import React from 'react';
import DigitalFileInfo from './DigitalFileInfo';
import DigitalProductActions from './DigitalProductActions';

export default function DigitalProductDetails({ product, onBuyNow }) {
    return (
        <div className="space-y-6">
            {product.digital_file && <DigitalFileInfo
                format={product.digital_file.format}
                size={`${(product.digital_file.size / 1024 / 1024).toLocaleString('fr', { maximumFractionDigits: 2 })} Mo`}
            />}
            {product.digital_file ? <DigitalProductActions onBuyNow={onBuyNow} /> : <p role="status" className="text-sm text-slate-600">Ce produit numérique est momentanément indisponible.</p>}
        </div>
    );
}
