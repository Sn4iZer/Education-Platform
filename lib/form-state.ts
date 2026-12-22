export type FieldName = "name" | "email" | "phone" | "message";

export type FormState = {
  status: "idle" | "success" | "invalid" | "rateLimited" | "unavailable";
  invalidFields: FieldName[];
  values: Partial<Record<FieldName, string>>;
};

export const initialFormState: FormState = {
  status: "idle",
  invalidFields: [],
  values: {},
};
