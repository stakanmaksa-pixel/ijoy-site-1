import type { Metadata } from "next";
import { ModelColors } from "../ModelColors";

export const metadata: Metadata = { title: "Модели и цвета устройств" };

export default async function Range({searchParams}:PageProps<"/catalog/colors">) {
  return <ModelColors apple={false} group={(await searchParams).group} />;
}
