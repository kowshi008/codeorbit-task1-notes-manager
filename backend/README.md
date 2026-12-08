# Task 1 - Simple REST API (Node.js + Express)

Notes API using an in-memory array.

## Run
```
npm install
npm start
```
Open **http://localhost:3000** in your browser for the demo front end (API Inspector shows every request/response).

## Endpoints
| Method | URL | Body | Success |
|---|---|---|---|
| POST | /notes | `{"title":"..","content":".."}` | 201 + note |
| GET | /notes | - | 200 + array |
| GET | /notes/:id | - | 200 + note / 404 |
| PUT | /notes/:id | `{"title":"..","content":".."}` | 200 + note / 404 / 400 |
| DELETE | /notes/:id | - | 200 + message / 404 |

## Testing with Postman
Import the URLs above, set body to raw -> JSON for POST/PUT. Add screenshots here.
