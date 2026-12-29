import { StockReportModule } from "@/components/modules";

export default async function StockReportPage({ params }: { params: Promise<{ symbol: string }> }) {
  const { symbol } = await params;
  return <StockReportModule symbol={symbol} />;
}
