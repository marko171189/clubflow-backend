# ClubFlow Backend

REST API for managing sports clubs, developed as a student
project for the Web Applications course at FIPU.

## Technologies

- Node.js
- Express.js
- MySQL
- JWT
- bcrypt
- dotenv
- CORS

## Features

- Club registration and authentication
- Member management
- Membership fees and payments
- Training and attendance management
- Body measurements
- Club statistics
- Club settings

## Installation

1. Clone the repository:

   ```bash
   git clone https://github.com/marko171189/clubflow-backend.git
   ```

2. Open the project directory:

   ```bash
   cd clubflow-backend
   ```

3. Install dependencies:

   ```bash
   npm install
   ```

4. Execute `database/schema.sql` in MySQL Workbench.

5. Create a `.env` file using `.env.example` as a template.
   Enter your MySQL credentials and a strong, randomly generated JWT secret.

6. Start the server:

   ```bash
   npx nodemon index.js
   ```

The server is available at http://localhost:3000.

## Database

The database contains seven tables:

- clubs
- members
- membership_fees
- payments
- trainings
- attendance
- measurements

## API Testing

API endpoints are tested using Postman.
Protected endpoints require a JWT Bearer token.

## API dokumentacija

Specifikacija backenda izrađena je u Postmanu i obuhvaća svih 29 API ruta, podržane HTTP metode, JSON zahtjeve i primjere odgovora.

[ClubFlow API – Postman dokumentacija](https://documenter.getpostman.com/view/30309468/2sBYPzXWiU)
