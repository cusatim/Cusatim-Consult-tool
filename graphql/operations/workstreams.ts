import { gql } from '@apollo/client'

export const GET_WORKSTREAMS = gql`
  query GetWorkstreams($filter: WorkstreamFilter) {
    workstreams(filter: $filter) {
      id
      title
      description
      status
      steps
      progress
      owner {
        id
        name
        email
      }
      tags
      createdAt
      updatedAt
    }
  }
`

export const GET_WORKSTREAM = gql`
  query GetWorkstream($id: ID!) {
    workstream(id: $id) {
      id
      title
      description
      status
      steps
      progress
      owner {
        id
        name
        email
      }
      organization {
        id
        name
      }
      tags
      createdAt
      updatedAt
    }
  }
`

export const CREATE_WORKSTREAM = gql`
  mutation CreateWorkstream($input: CreateWorkstreamInput!) {
    createWorkstream(input: $input) {
      id
      title
      description
      status
      steps
      owner {
        id
        name
        email
      }
      createdAt
    }
  }
`

export const UPDATE_WORKSTREAM = gql`
  mutation UpdateWorkstream($id: ID!, $input: UpdateWorkstreamInput!) {
    updateWorkstream(id: $id, input: $input) {
      id
      title
      description
      status
      steps
      progress
      updatedAt
    }
  }
`

export const DELETE_WORKSTREAM = gql`
  mutation DeleteWorkstream($id: ID!) {
    deleteWorkstream(id: $id)
  }
`