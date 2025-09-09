import { ProfileApi } from '../../api/ProfileApi'

// Mock Apollo Client
jest.mock('@/lib/apollo-client', () => ({
  client: {
    query: jest.fn(),
    mutate: jest.fn()
  }
}))

// Mock fetch
global.fetch = jest.fn() as jest.MockedFunction<typeof fetch>

describe('ProfileApi', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('getProfile', () => {
    it('should fetch user profile successfully', async () => {
      const mockProfile = {
        id: '1',
        email: 'test@example.com',
        name: 'Test User',
        image: null,
        createdAt: '2023-01-01T00:00:00Z',
        updatedAt: '2023-01-01T00:00:00Z'
      }

      const { client: apolloClient } = require('@/lib/apollo-client')
      apolloClient.query.mockResolvedValueOnce({
        data: { me: mockProfile }
      })

      const result = await ProfileApi.getProfile()

      expect(result).toEqual(mockProfile)
      expect(apolloClient.query).toHaveBeenCalledTimes(1)
    })

    it('should throw error when profile not found', async () => {
      const { client: apolloClient } = require('@/lib/apollo-client')
      apolloClient.query.mockResolvedValueOnce({
        data: { me: null }
      })

      await expect(ProfileApi.getProfile()).rejects.toThrow('Failed to load profile')
    })
  })

  describe('updateProfile', () => {
    it('should update profile successfully', async () => {
      const mockUpdateData = {
        name: 'Updated Name',
        email: 'updated@example.com'
      }

      const mockResponse = {
        success: true,
        message: 'Profile updated successfully',
        user: {
          id: '1',
          email: 'updated@example.com',
          name: 'Updated Name',
          updatedAt: '2023-01-02T00:00:00Z'
        }
      }

      const { client: apolloClient } = require('@/lib/apollo-client')
      apolloClient.mutate.mockResolvedValueOnce({
        data: { updateProfile: mockResponse }
      })

      const result = await ProfileApi.updateProfile(mockUpdateData)

      expect(result).toEqual(mockResponse)
      expect(apolloClient.mutate).toHaveBeenCalledWith({
        mutation: expect.any(Object),
        variables: { input: mockUpdateData },
        refetchQueries: expect.any(Array)
      })
    })
  })

  describe('changePassword', () => {
    it('should change password successfully', async () => {
      const mockPasswordData = {
        currentPassword: 'oldpassword',
        newPassword: 'newpassword123',
        confirmPassword: 'newpassword123'
      }

      const mockResponse = {
        success: true,
        message: 'Password changed successfully'
      }

      const { client: apolloClient } = require('@/lib/apollo-client')
      apolloClient.mutate.mockResolvedValueOnce({
        data: { changePassword: mockResponse }
      })

      const result = await ProfileApi.changePassword(mockPasswordData)

      expect(result).toEqual(mockResponse)
    })

    it('should throw error for password mismatch', async () => {
      const mockPasswordData = {
        currentPassword: 'oldpassword',
        newPassword: 'newpassword123',
        confirmPassword: 'differentpassword'
      }

      await expect(ProfileApi.changePassword(mockPasswordData))
        .rejects.toThrow('Password confirmation does not match')
    })

    it('should throw error for weak password', async () => {
      const mockPasswordData = {
        currentPassword: 'oldpassword',
        newPassword: 'weak',
        confirmPassword: 'weak'
      }

      await expect(ProfileApi.changePassword(mockPasswordData))
        .rejects.toThrow('Password must be at least 8 characters long')
    })
  })

  describe('uploadProfileImage', () => {
    it('should upload image successfully', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' })
      const mockImageUrl = 'https://example.com/image.jpg'

      ;(fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
        ok: true,
        json: async () => ({ imageUrl: mockImageUrl })
      } as Response)

      const result = await ProfileApi.uploadProfileImage(mockFile)

      expect(result).toBe(mockImageUrl)
      expect(fetch).toHaveBeenCalledWith('/api/profile/upload-image', {
        method: 'POST',
        body: expect.any(FormData)
      })
    })

    it('should throw error on upload failure', async () => {
      const mockFile = new File(['test'], 'test.jpg', { type: 'image/jpeg' })

      ;(fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
        ok: false,
        json: async () => ({ message: 'Upload failed' })
      } as Response)

      await expect(ProfileApi.uploadProfileImage(mockFile))
        .rejects.toThrow('Failed to upload profile image')
    })
  })

  describe('deleteAccount', () => {
    it('should delete account successfully', async () => {
      const mockResponse = {
        success: true,
        message: 'Account deleted successfully'
      }

      ;(fetch as jest.MockedFunction<typeof fetch>).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      } as Response)

      const result = await ProfileApi.deleteAccount()

      expect(result).toEqual(mockResponse)
      expect(fetch).toHaveBeenCalledWith('/api/profile/delete-account', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json'
        }
      })
    })
  })
})