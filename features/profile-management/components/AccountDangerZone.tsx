'use client'

import { useState } from 'react'
import { signOut } from 'next-auth/react'
import { ProfileApi } from '../api/ProfileApi'

export const AccountDangerZone: React.FC = () => {
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false)
  const [deleteText, setDeleteText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDeleteAccount = async () => {
    if (deleteText !== 'DELETE MY ACCOUNT') {
      setError('Please type "DELETE MY ACCOUNT" to confirm')
      return
    }

    setIsDeleting(true)
    setError(null)

    try {
      const response = await ProfileApi.deleteAccount()
      
      if (response.success) {
        // Sign out the user after successful deletion
        await signOut({ 
          callbackUrl: '/',
          redirect: true 
        })
      } else {
        setError(response.message || 'Failed to delete account')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete account')
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="bg-white shadow sm:rounded-lg border-l-4 border-red-500">
      <div className="px-4 py-5 sm:p-6">
        <div className="md:grid md:grid-cols-3 md:gap-6">
          <div className="md:col-span-1">
            <h3 className="text-lg font-medium leading-6 text-red-900">
              Danger Zone
            </h3>
            <p className="mt-1 text-sm text-red-600">
              Permanently delete your account and all associated data.
            </p>
          </div>
          <div className="mt-5 md:col-span-2 md:mt-0">
            <div className="bg-red-50 border border-red-200 rounded-md p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0">
                  <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </div>
                <div className="ml-3 flex-1">
                  <h4 className="text-sm font-medium text-red-800">
                    This action cannot be undone
                  </h4>
                  <div className="mt-2 text-sm text-red-700">
                    <p>
                      Deleting your account will permanently remove:
                    </p>
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>Your profile and account information</li>
                      <li>All your playbooks and documents</li>
                      <li>All your workstreams and collaboration history</li>
                      <li>All associated files and exports</li>
                    </ul>
                  </div>
                </div>
              </div>
              
              {!showDeleteConfirmation ? (
                <div className="mt-4">
                  <button
                    onClick={() => setShowDeleteConfirmation(true)}
                    className="bg-red-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    Delete My Account
                  </button>
                </div>
              ) : (
                <div className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="deleteConfirmation" className="block text-sm font-medium text-red-800">
                      Type "DELETE MY ACCOUNT" to confirm:
                    </label>
                    <input
                      type="text"
                      id="deleteConfirmation"
                      value={deleteText}
                      onChange={(e) => setDeleteText(e.target.value)}
                      className="mt-1 block w-full border-red-300 rounded-md shadow-sm focus:border-red-500 focus:ring-red-500 sm:text-sm"
                      placeholder="DELETE MY ACCOUNT"
                    />
                  </div>

                  {error && (
                    <div className="p-3 bg-red-100 border border-red-300 rounded-md">
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <div className="flex space-x-3">
                    <button
                      onClick={handleDeleteAccount}
                      disabled={isDeleting || deleteText !== 'DELETE MY ACCOUNT'}
                      className="bg-red-600 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {isDeleting ? 'Deleting Account...' : 'Delete My Account'}
                    </button>
                    <button
                      onClick={() => {
                        setShowDeleteConfirmation(false)
                        setDeleteText('')
                        setError(null)
                      }}
                      disabled={isDeleting}
                      className="bg-gray-300 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}