// Profile Management API Service Layer
import { gql } from '@apollo/client'
import { client as apolloClient } from '@/lib/apollo-client'
import type { 
  UserProfile, 
  UpdateProfileData, 
  ChangePasswordData,
  UpdateProfileResponse,
  ChangePasswordResponse
} from '../types'

const GET_PROFILE = gql`
  query GetUserProfile {
    me {
      id
      email
      name
      image
      createdAt
      updatedAt
    }
  }
`

const UPDATE_PROFILE = gql`
  mutation UpdateProfile($input: UpdateProfileInput!) {
    updateProfile(input: $input) {
      success
      message
      user {
        id
        email
        name
        image
        updatedAt
      }
    }
  }
`

const CHANGE_PASSWORD = gql`
  mutation ChangePassword($input: ChangePasswordInput!) {
    changePassword(input: $input) {
      success
      message
    }
  }
`

export class ProfileApi {
  /**
   * Get current user's profile
   */
  static async getProfile(): Promise<UserProfile> {
    try {
      const { data } = await apolloClient.query({
        query: GET_PROFILE,
        fetchPolicy: 'network-only' // Always fetch fresh data
      })

      if (!data?.me) {
        throw new Error('Profile not found')
      }

      return data.me
    } catch (error) {
      console.error('Error fetching profile:', error)
      throw new Error('Failed to load profile')
    }
  }

  /**
   * Update user profile
   */
  static async updateProfile(data: UpdateProfileData): Promise<UpdateProfileResponse> {
    try {
      const { data: result } = await apolloClient.mutate({
        mutation: UPDATE_PROFILE,
        variables: {
          input: data
        },
        // Update cache after successful mutation
        refetchQueries: [{ query: GET_PROFILE }]
      })

      if (!result?.updateProfile) {
        throw new Error('Update profile mutation failed')
      }

      return result.updateProfile
    } catch (error) {
      console.error('Error updating profile:', error)
      throw new Error('Failed to update profile')
    }
  }

  /**
   * Change user password
   */
  static async changePassword(data: ChangePasswordData): Promise<ChangePasswordResponse> {
    try {
      // Validate password confirmation
      if (data.newPassword !== data.confirmPassword) {
        throw new Error('Password confirmation does not match')
      }

      // Basic password validation
      if (data.newPassword.length < 8) {
        throw new Error('Password must be at least 8 characters long')
      }

      const { data: result } = await apolloClient.mutate({
        mutation: CHANGE_PASSWORD,
        variables: {
          input: {
            currentPassword: data.currentPassword,
            newPassword: data.newPassword
          }
        }
      })

      if (!result?.changePassword) {
        throw new Error('Change password mutation failed')
      }

      return result.changePassword
    } catch (error) {
      console.error('Error changing password:', error)
      throw new Error(error instanceof Error ? error.message : 'Failed to change password')
    }
  }

  /**
   * Upload profile image (REST endpoint)
   */
  static async uploadProfileImage(file: File): Promise<string> {
    try {
      const formData = new FormData()
      formData.append('image', file)

      const response = await fetch('/api/profile/upload-image', {
        method: 'POST',
        body: formData
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to upload image')
      }

      const { imageUrl } = await response.json()
      return imageUrl
    } catch (error) {
      console.error('Error uploading profile image:', error)
      throw new Error('Failed to upload profile image')
    }
  }

  /**
   * Delete user account
   */
  static async deleteAccount(): Promise<{ success: boolean; message: string }> {
    try {
      const response = await fetch('/api/profile/delete-account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.message || 'Failed to delete account')
      }

      return await response.json()
    } catch (error) {
      console.error('Error deleting account:', error)
      throw new Error('Failed to delete account')
    }
  }
}