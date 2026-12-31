import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { fetchProducts, fetchUploadedExcelData, searchProducts, uploadExcelFile } from "../api/catalogApi";

export const CATALOG_KEYS = {
  all: ["catalog"],
  products: (search) => ["catalog", "products", search || ""],
  latestUpload: ["catalog", "latestUpload"],
  uploadById: (id) => ["catalog", "upload", id],
};

/**
 * Query hook for the Product Catalog page.
 * Starts disabled until you connect your backend (flip `enabled: true` once ready),
 * or let it fetch automatically when your API server is running.
 */
export function useProductsQuery(searchQuery = "", { enabled = false } = {}) {
  return useQuery({
    queryKey: CATALOG_KEYS.products(searchQuery),
    queryFn: () => fetchProducts(searchQuery),
    enabled,
  });
}

/**
 * Mutation hook for uploading an Excel file to the backend.
 * On success, caches the parsed upload result under `CATALOG_KEYS.latestUpload`
 * so the Uploaded Data page displays it immediately.
 */
export function useUploadExcelMutation({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file) => uploadExcelFile(file),
    onSuccess: (result) => {
      // Cache the uploaded Excel payload for the /uploaded-data page
      queryClient.setQueryData(CATALOG_KEYS.latestUpload, result);
      if (result?.uploadId) {
        queryClient.setQueryData(CATALOG_KEYS.uploadById(result.uploadId), result);
      }
      // Refresh catalog products query
      queryClient.invalidateQueries({ queryKey: CATALOG_KEYS.all });

      if (onSuccess) onSuccess(result);
    },
    onError: (error) => {
      if (onError) onError(error);
    },
  });
}

export function useSearchProducts({ onSuccess, onError } = {}) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (searchQuery) => searchProducts(searchQuery),
    onSuccess: (result) => {
      // Cache the uploaded Excel payload for the /uploaded-data page
      queryClient.setQueryData(CATALOG_KEYS.latestUpload, result);
      if (result?.uploadId) {
        queryClient.setQueryData(CATALOG_KEYS.uploadById(result.uploadId), result);
      }
      // Refresh catalog products query
      queryClient.invalidateQueries({ queryKey: CATALOG_KEYS.all });

      if (onSuccess) onSuccess(result);
    },
    onError: (error) => {
      if (onError) onError(error);
    },
  });
}

/**
 * Query hook to read the latest uploaded Excel payload from TanStack Query cache
 * (and optionally re-fetch from the backend if an uploadId is provided).
 */
export function useUploadedDataQuery(uploadId) {
  const queryClient = useQueryClient();
  const cachedLatest = queryClient.getQueryData(CATALOG_KEYS.latestUpload);

  return useQuery({
    queryKey: uploadId ? CATALOG_KEYS.uploadById(uploadId) : CATALOG_KEYS.latestUpload,
    queryFn: () => fetchUploadedExcelData(uploadId),
    enabled: Boolean(uploadId && !cachedLatest),
    initialData: cachedLatest,
  });
}
