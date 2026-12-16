import Link from "next/link";
import { requireCustomer } from "@/lib/customer";
import { getProducts } from "@/lib/products";
import { ProductCard } from "@/components/storefront";
import { FavoriteButton } from "@/components/customer-links";

export default async function Wishlist() {
  const user = await requireCustomer();
  const items = user.wishlist?.items ?? [];
  const products = new Map((items.length ? await getProducts() : []).map(p => [p.id, p]));
  return <div className="shell">
    <div className="shophead"><h1>My wishlist</h1></div>
    {!items.length ? <div className="empty"><p>Tap the heart on a product to save it here.</p>
      <Link className="btn" href="/shop">Browse products</Link></div> :
      <div className="grid">{items.map(({productId}) => {
        const product = products.get(productId);
        return product ? <ProductCard key={productId} product={product}/> :
          <div className="empty" key={productId}>Product unavailable <FavoriteButton id={productId} label/></div>;
      })}</div>}
  </div>;
}
