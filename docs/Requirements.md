Requirements

- Road image prefered
  Objective: to build an app that can create annotations based on a given image where users can "draw" rectangles or boxes around objects and then create anotations.
- The annotations will have label, description, usual metadata (timestamp, size, etc.)
- Annotations will be stored in a database and can be retrieved later for analysis or review.
- The app should have a user-friendly interface that allows users to easily create and manage their annotations
- only one user will be using it at a time, so no need for user management or authentication.
- Think about users using the crosspoint pointer and then click and dragging to create the rectangles or boxes around the objects in the image.
- There can be more than one annotation at a time per image, so users should be able to create multiple annotations on the same image.
- The image is stored locally on the user's device, so the app should be able to access and display the image for annotation.
- Use react to build this, potentially Three.js if you need to.
