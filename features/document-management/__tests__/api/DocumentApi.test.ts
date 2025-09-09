import { DocumentApi } from '../../api/DocumentApi'
import type { Document } from '../../types'

// Mock data for testing
const mockDocument: Omit<Document, 'id' | 'lastModified' | 'createdAt' | 'updatedAt' | 'createdBy'> = {
  title: 'Test Document',
  type: 'playbook',
  status: 'draft',
  progress: 50,
  owner: { name: 'Test User', avatar: '', initials: 'TU' },
  collaborators: [{ name: 'Collaborator', avatar: '', initials: 'CO' }],
  tags: ['test', 'document'],
  description: 'Test document description'
}

describe('DocumentApi', () => {
  beforeEach(() => {
    // Clear localStorage mock before each test
    localStorage.clear()
    jest.clearAllMocks()
  })

  describe('getDocuments', () => {
    it('should return mock documents when no stored documents exist', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await DocumentApi.getDocuments()

      // Should return the 2 mock documents
      expect(result).toHaveLength(2)
      expect(result[0]).toMatchObject({
        id: '1',
        title: 'AI Implementation Playbook - Healthcare',
        type: 'playbook',
        status: 'active'
      })
      expect(result[1]).toMatchObject({
        id: '2',
        title: 'Data Privacy Workstream',
        type: 'workstream',
        status: 'review'
      })
    })

    it('should combine stored and mock documents, avoiding duplicates', async () => {
      const storedDoc: Document = {
        ...mockDocument,
        id: 'stored-1',
        lastModified: new Date(),
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: 'Test User'
      }
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([storedDoc]))

      const result = await DocumentApi.getDocuments()

      // Should return stored document + 2 mock documents (3 total)
      expect(result).toHaveLength(3)
      expect(result.some(doc => doc.id === 'stored-1')).toBe(true)
      expect(result.some(doc => doc.id === '1')).toBe(true)
      expect(result.some(doc => doc.id === '2')).toBe(true)
    })

    it('should filter documents by search query', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await DocumentApi.getDocuments({ search: 'AI Implementation' })

      expect(result).toHaveLength(1)
      expect(result[0].title).toContain('AI Implementation')
    })

    it('should filter documents by status', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await DocumentApi.getDocuments({ status: 'active' })

      expect(result).toHaveLength(1)
      expect(result[0].status).toBe('active')
    })

    it('should filter documents by type', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await DocumentApi.getDocuments({ type: 'workstream' })

      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('workstream')
    })
  })

  describe('createDocument', () => {
    it('should create a new document with default properties', async () => {
      const result = await DocumentApi.createDocument('policy')

      expect(result).toMatchObject({
        id: expect.stringMatching(/^doc_\d+$/),
        title: 'New policy',
        type: 'policy',
        status: 'draft',
        progress: 0,
        owner: { name: 'Current User', avatar: '', initials: 'CU' },
        collaborators: [],
        tags: [],
        description: 'A new policy document'
      })
      expect(result.lastModified).toBeInstanceOf(Date)
      expect(result.createdAt).toBeInstanceOf(Date)
      expect(result.updatedAt).toBeInstanceOf(Date)
    })
  })

  describe('saveDocument', () => {
    it('should save document to localStorage', async () => {
      const result = await DocumentApi.saveDocument(mockDocument)

      expect(result).toMatchObject({
        ...mockDocument,
        id: expect.stringMatching(/^doc_\d+$/),
        progress: 100, // Default progress when not specified
        lastModified: expect.any(Date),
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date)
      })
      expect(localStorage.setItem).toHaveBeenCalledWith(
        'documents',
        expect.stringContaining(result.id)
      )
    })

    it('should use provided progress value', async () => {
      const docWithProgress = { ...mockDocument, progress: 75 }
      const result = await DocumentApi.saveDocument(docWithProgress)

      expect(result.progress).toBe(75)
    })
  })

  describe('getDocument', () => {
    it('should return specific document by id', async () => {
      const storedDoc = { ...mockDocument, id: 'test-id' }
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([storedDoc]))

      const result = await DocumentApi.getDocument('test-id')

      expect(result).toMatchObject({ ...mockDocument, id: 'test-id' })
    })

    it('should return mock document by id', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(null)

      const result = await DocumentApi.getDocument('1')

      expect(result).toMatchObject({
        id: '1',
        title: 'AI Implementation Playbook - Healthcare'
      })
    })

    it('should return null for non-existent id', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([]))

      const result = await DocumentApi.getDocument('non-existent')

      expect(result).toBeNull()
    })
  })

  describe('deleteDocument', () => {
    it('should log deletion message', async () => {
      const consoleSpy = jest.spyOn(console, 'log').mockImplementation()

      await DocumentApi.deleteDocument('test-id')

      expect(consoleSpy).toHaveBeenCalledWith('Deleting document test-id')

      consoleSpy.mockRestore()
    })
  })

  describe('duplicateDocument', () => {
    it('should duplicate existing document', async () => {
      const originalDoc = { ...mockDocument, id: 'original-id' }
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([originalDoc]))

      const result = await DocumentApi.duplicateDocument('original-id')

      expect(result).toMatchObject({
        ...originalDoc,
        id: expect.stringMatching(/^doc_\d+$/),
        title: `${originalDoc.title} (Copy)`,
        status: 'draft',
        progress: 0,
        owner: { name: 'Current User', avatar: '', initials: 'CU' },
        collaborators: [],
        tags: [],
        description: `A copy of ${originalDoc.title}`
      })
      expect(result.id).not.toBe('original-id')
    })

    it('should throw error for non-existent document', async () => {
      localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify([]))

      await expect(
        DocumentApi.duplicateDocument('non-existent')
      ).rejects.toThrow('Document not found')
    })
  })
})