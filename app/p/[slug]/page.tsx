import PublicShell from "@/components/PublicShell";
import { CustomPageView } from "@/components/site/PathBlocks";

// Trang do Admin tự tạo ở Quản lý giao diện › Trang & module (nội dung = các khối). Không cần sửa code.
// Danh sách trang nằm trong CSDL nên chỉ dựng sẵn 1 trang mẫu; các slug khác được render khi có yêu cầu.
export function generateStaticParams() {
  return [{ slug: "gioi-thieu" }];
}

export default async function CustomPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  return (
    <PublicShell>
      <CustomPageView slug={slug} />
    </PublicShell>
  );
}
