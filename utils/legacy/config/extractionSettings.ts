// Extraction settings and synonyms used for table canonicalization
// NOTE: These are configuration values, not business logic. They can be
// overridden at runtime via environment variable TABLE_COLUMN_SYNONYMS (JSON).

export type ColumnSynonyms = {
  product: string[];
  quantity: string[];
  unitPrice: string[];
  totalPrice: string[];
};

const defaultSynonyms: ColumnSynonyms = {
  product: [
    'product', 'item', 'name', 'description', 'sku', 'model', 'article',
    'produto', 'producto', 'produkt', 'prodotto', 'товар'
  ],
  quantity: [
    'qty', 'quantity', 'amount', 'count', 'pcs', 'pieces', 'qnt', 'qty.',
    'quantidade', 'cantidad', 'menge', 'quantità', 'кол-во'
  ],
  unitPrice: [
    'unit price', 'price', 'price/ea', 'per unit', 'unit', 'cijena',
    'preço', 'precio', 'preis', 'prezzo', 'цена'
  ],
  totalPrice: [
    'total', 'amount', 'line total', 'sum', 'subtotal', 'valor', 'importe',
    'gesamt', 'totale', 'итог'
  ],
};

export function getColumnSynonyms(): ColumnSynonyms {
  try {
    const fromEnv = process.env.TABLE_COLUMN_SYNONYMS;
    if (fromEnv) {
      const parsed = JSON.parse(fromEnv);
      return {
        product: parsed.product || defaultSynonyms.product,
        quantity: parsed.quantity || defaultSynonyms.quantity,
        unitPrice: parsed.unitPrice || defaultSynonyms.unitPrice,
        totalPrice: parsed.totalPrice || defaultSynonyms.totalPrice,
      };
    }
  } catch {}
  return defaultSynonyms;
}


