export interface ProductData {
  name: string;
  ingredients: string;
  imageUrl?: string;
  found: boolean;
}

export const getProductByBarcode = async (barcode: string): Promise<ProductData> => {
  try {
    const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`);
    const data = await response.json();

    if (data.status === 1 && data.product) {
      return {
        name: data.product.product_name || "Unknown Product",
        ingredients: data.product.ingredients_text || "",
        imageUrl: data.product.image_url,
        found: true
      };
    }
    return { name: "", ingredients: "", found: false };
  } catch (error) {
    console.error("Error fetching product:", error);
    return { name: "", ingredients: "", found: false };
  }
};