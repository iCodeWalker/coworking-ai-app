Read `AGENTS.md` before starting

## Goal

Build the `/editor` home screen and add the project dailogs/sidebar actions. No API calls or persistence yet.

## Editor Home

Reuse the existing editor layout. Do not modify the navbar or sidebar behaviour.

In center of the page, add:

- heading: `Create a project or open an exisiting one`.
- description: `Start a new architecture workspace, or choose a project from the sidebar.`
- `New Project` button with a `Plus` icon

Keep the layout minimal. Do not wrap this content in cards.

Clicking `New Project` should open the Create Project dailog.

## Dailogs

### Create Project

- project name input.
- live slug preview based on name.
- preview updates as the user types.

### Rename Project

- prefilled project name input.
- current project name as shown in the description.
- input auto-focuses
- Enter submits.

### Delete Projects

- destructive confirmatin only.
- no input.
- confirm button uses destructive styling.

## Sidebar

Add project item actions:

- rename
- delete

Show actions only for owned projects.

Hide actions for shared/collaborator projects.

On mobile:

- tapping outside the sidebar closes it.
- add a backdrop scrim.

## Implementation

Create a dedicated hook to manage:

- dailog state
- form state
- loading state

Wire:

- editor home `New Project` -> Create dailog
- sidebar create -> Create dailog
- sidebar rename -> Rename dailog
- sidebar delete -> Delete dailog

Use mock project data only. Do not add API calls or persistence.

## Check When Done

- sidebar actions are wired
- slug preview works
- no typescript errors
- no lint errors
