export const SAFE_CLIENT_ERROR_MESSAGE =
  "CHẠM gặp sự cố tạm thời. Hãy tải lại trang để tiếp tục.";

export const toSafeClientErrorMessage = (error: unknown): string => {
  void error;
  return SAFE_CLIENT_ERROR_MESSAGE;
};
