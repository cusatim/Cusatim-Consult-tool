import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import WorkstreamCreator from '../../components/WorkstreamCreator'
import { WorkstreamApi } from '../../api/WorkstreamApi'

// Mock the API
jest.mock('../../api/WorkstreamApi')
const mockWorkstreamApi = WorkstreamApi as jest.Mocked<typeof WorkstreamApi>

// Mock the UI components
jest.mock('@/components/ui/button', () => ({
  Button: ({ children, onClick, ...props }: any) => (
    <button onClick={onClick} {...props}>
      {children}
    </button>
  )
}))

jest.mock('@/components/ui/input', () => ({
  Input: ({ value, onChange, ...props }: any) => (
    <input value={value} onChange={onChange} {...props} />
  )
}))

jest.mock('@/components/ui/textarea', () => ({
  Textarea: ({ value, onChange, ...props }: any) => (
    <textarea value={value} onChange={onChange} {...props} />
  )
}))

jest.mock('@/components/ui/card', () => ({
  Card: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardContent: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardHeader: ({ children, ...props }: any) => <div {...props}>{children}</div>,
  CardTitle: ({ children, ...props }: any) => <h3 {...props}>{children}</h3>
}))

jest.mock('@/components/ui/badge', () => ({
  Badge: ({ children, ...props }: any) => <span {...props}>{children}</span>
}))

describe('WorkstreamCreator', () => {
  const mockOnBack = jest.fn()

  beforeEach(() => {
    jest.clearAllMocks()
    mockWorkstreamApi.saveWorkstream.mockResolvedValue({
      id: 'test-id',
      title: 'Test Workstream',
      description: 'Test Description',
      status: 'draft',
      owner: { name: 'Current User', avatar: '', initials: 'CU' },
      collaborators: [],
      steps: [],
      tags: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      progress: 0
    })
  })

  it('should render correctly', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    expect(screen.getByText('Workstream Details')).toBeInTheDocument()
    expect(screen.getByText('Process Steps')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Enter workstream title...')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Describe the purpose and goals of this workstream...')).toBeInTheDocument()
  })

  it('should handle title input change', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const titleInput = screen.getByPlaceholderText('Enter workstream title...')
    fireEvent.change(titleInput, { target: { value: 'New Workstream Title' } })

    expect(titleInput).toHaveValue('New Workstream Title')
  })

  it('should handle description input change', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const descriptionTextarea = screen.getByPlaceholderText('Describe the purpose and goals of this workstream...')
    fireEvent.change(descriptionTextarea, { target: { value: 'New description' } })

    expect(descriptionTextarea).toHaveValue('New description')
  })

  it('should add a new step when Add Step button is clicked', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const addStepButton = screen.getByText('Add Step')
    fireEvent.click(addStepButton)

    expect(screen.getByText('Step 1')).toBeInTheDocument()
    expect(screen.getByPlaceholderText('Step title...')).toBeInTheDocument()
  })

  it('should remove a step when delete button is clicked', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    // Add a step first
    const addStepButton = screen.getByText('Add Step')
    fireEvent.click(addStepButton)

    expect(screen.getByText('Step 1')).toBeInTheDocument()

    // Find and click the delete button (trash icon)
    const deleteButton = screen.getByRole('button', { name: '' }) // Button with just icon
    fireEvent.click(deleteButton)

    expect(screen.queryByText('Step 1')).not.toBeInTheDocument()
  })

  it('should add tags', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const tagInput = screen.getByPlaceholderText('Add a tag...')
    fireEvent.change(tagInput, { target: { value: 'test-tag' } })

    const addTagButton = screen.getByRole('button', { name: '' }) // Tag icon button
    fireEvent.click(addTagButton)

    expect(screen.getByText('test-tag')).toBeInTheDocument()
    expect(tagInput).toHaveValue('')
  })

  it('should not add duplicate tags', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const tagInput = screen.getByPlaceholderText('Add a tag...')
    const addTagButton = screen.getByRole('button', { name: '' }) // Tag icon button

    // Add first tag
    fireEvent.change(tagInput, { target: { value: 'duplicate-tag' } })
    fireEvent.click(addTagButton)

    // Try to add the same tag again
    fireEvent.change(tagInput, { target: { value: 'duplicate-tag' } })
    fireEvent.click(addTagButton)

    // Should only show one instance of the tag
    expect(screen.getAllByText('duplicate-tag')).toHaveLength(1)
  })

  it('should call onBack when Back button is clicked', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const backButton = screen.getByText('Back to Dashboard')
    fireEvent.click(backButton)

    expect(mockOnBack).toHaveBeenCalledTimes(1)
  })

  it('should save workstream when Save button is clicked with valid data', async () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    // Fill in required data
    const titleInput = screen.getByPlaceholderText('Enter workstream title...')
    const descriptionTextarea = screen.getByPlaceholderText('Describe the purpose and goals of this workstream...')
    
    fireEvent.change(titleInput, { target: { value: 'Test Workstream' } })
    fireEvent.change(descriptionTextarea, { target: { value: 'Test Description' } })

    const saveButton = screen.getByText('Save Workstream')
    fireEvent.click(saveButton)

    await waitFor(() => {
      expect(mockWorkstreamApi.saveWorkstream).toHaveBeenCalledWith({
        title: 'Test Workstream',
        description: 'Test Description',
        status: 'draft',
        owner: { name: 'Current User', avatar: '', initials: 'CU' },
        collaborators: [],
        steps: [],
        tags: [],
        progress: 0
      })
    })

    expect(mockOnBack).toHaveBeenCalledTimes(1)
  })

  it('should not save workstream when title is empty', () => {
    render(<WorkstreamCreator onBack={mockOnBack} />)

    const saveButton = screen.getByText('Save Workstream')
    expect(saveButton).toBeDisabled()
  })

  it('should show saving state when save is in progress', async () => {
    // Make the save operation take some time
    mockWorkstreamApi.saveWorkstream.mockImplementation(() => 
      new Promise(resolve => setTimeout(() => resolve({
        id: 'test-id',
        title: 'Test Workstream',
        description: 'Test Description',
        status: 'draft',
        owner: { name: 'Current User', avatar: '', initials: 'CU' },
        collaborators: [],
        steps: [],
        tags: [],
        createdAt: new Date(),
        updatedAt: new Date(),
        progress: 0
      }), 100))
    )

    render(<WorkstreamCreator onBack={mockOnBack} />)

    // Fill in required data
    const titleInput = screen.getByPlaceholderText('Enter workstream title...')
    fireEvent.change(titleInput, { target: { value: 'Test Workstream' } })

    const saveButton = screen.getByText('Save Workstream')
    fireEvent.click(saveButton)

    // Should show saving state
    expect(screen.getByText('Saving...')).toBeInTheDocument()

    await waitFor(() => {
      expect(mockOnBack).toHaveBeenCalledTimes(1)
    })
  })
})