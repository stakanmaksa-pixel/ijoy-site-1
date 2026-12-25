import type { Metadata } from "next";
import { ModelColors } from "../ModelColors";

export const metadata: Metadata = { title: "Модели и цвета Apple" };

export default async function Range({searchParams}:PageProps<"/catalog/apple">) {
  return <ModelColors apple={true} group={(await searchParams).group} />;
}
