// Profile Management Feature Types

export interface UserProfile {
  id: string
  email: string
  name: string
  image?: string
  createdAt: string
  updatedAt: string
}

export interface UpdateProfileData {
  name?: string
  email?: string
  image?: string
}

export interface ChangePasswordData {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface ProfileFormData {
  name: string
  email: string
}

export interface PasswordFormData {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export interface ProfileState {
  profile: UserProfile | null
  isLoading: boolean
  error: string | null
}

export interface UpdateProfileResponse {
  success: boolean
  message: string
  profile?: UserProfile
}

export interface ChangePasswordResponse {
  success: boolean
  message: string
}