import { ProductEditor } from "@/components/admin/product-editor";

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  return <ProductEditor id={(await params).id} />;
}
