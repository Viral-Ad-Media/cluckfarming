import { requireCap } from "@/lib/session";
import { Uploader } from "../../_components/uploader";
import { PageTitle } from "../../_components/ui";

export const metadata = { title: "Upload New Media" };

export default async function UploadMedia() {
  await requireCap("upload_files");
  return (
    <>
      <PageTitle title="Upload New Media" />
      <div style={{ marginTop: 16 }}>
        <Uploader />
      </div>
    </>
  );
}
