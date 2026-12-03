export interface ProfileCategoryOption {
  id: string;
  label: string;
}

export interface EditProfileFilterState {
  categoryIds: string[];
  startDate: string;
  endDate: string;
}

export const PROFILE_CATEGORY_OPTIONS: ProfileCategoryOption[] = [
  { id: "profile-update", label: "Profile Update Request" },
  { id: "contact-update", label: "Contact Details Update" },
  { id: "bank-update", label: "Bank Details Update" },
  { id: "photo-update", label: "Profile Photo Update" },
];