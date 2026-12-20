import CatalogView from "./catalog-view";
import { loadCatalog } from "./catalog-server";

export default async function Page() {
  return <CatalogView items={await loadCatalog()} />;
}
