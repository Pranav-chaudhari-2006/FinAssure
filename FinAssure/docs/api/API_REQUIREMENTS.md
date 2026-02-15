# API Requirements for FinAssure

Based on the frontend service definitions (`frontend/src/services/apiServices.js`), the following API endpoints need to be implemented on the backend.

## Base URL
All endpoints should be prefixed with `/api` (or as configured in `.env`).

## Authentication (`/auth`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| POST | `/auth/register` | Register a new user | `{ name, email, phone, password }` | `{ token, user: { id, name, email, ... } }` |
| POST | `/auth/login` | Login user | `{ email, password }` | `{ token, user: { id, name, email, ... } }` |
| GET | `/auth/profile` | Get current user profile | - | `{ id, name, email, financialHealthScore, ... }` |
| PUT | `/auth/profile` | Update user profile | `{ name, phone, ... }` | `{ user }` |

## Portfolio (`/portfolio`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/portfolio` | Get all portfolio items | - | `[ { id, symbol, name, totalInvested, currentValue, ... } ]` |
| POST | `/portfolio/assets` | Add an asset to portfolio | `{ symbol, quantity, buyPrice, date, ... }` | `{ id, ... }` |
| POST | `/portfolio/assets/:id/sell` | Sell a portion or all of an asset | `{ quantity, sellPrice, date }` | `{ success: true, ... }` |
| PUT | `/portfolio/assets/:id` | Update asset details | `{ ... }` | `{ ... }` |
| GET | `/portfolio/pnl` | Get total Profit & Loss | - | `{ totalInvested, currentValue, totalPnL, pnlPercentage }` |

## Expenses (`/expenses`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/expenses` | Get expenses list (supports filtering) | `Query Params: ?category=Food&startDate=...&endDate=...` | `[ { id, date, category, amount, description, source, ... } ]` |
| POST | `/expenses` | Add a new expense | `{ date, category, amount, description, source }` | `{ id, ... }` |
| POST | `/expenses/parse-sms` | Parse SMS text to extract expense info | `{ smsText }` | `{ category, amount, date, description, ... }` |
| GET | `/expenses/stats` | Get expense statistics/breakdown | - | `{ total, byCategory: { ... }, monthlyTrend: [...] }` |
| DELETE | `/expenses/:id` | Delete an expense | - | `{ success: true }` |

## Investments (`/investments`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/investments` | Get all investments | - | `[...]` |
| POST | `/investments` | Create a new investment entry | `{ type, amount, date, details, ... }` | `{ id, ... }` |
| GET | `/investments/:type` | Get investments by type | - | `[...]` |
| PUT | `/investments/:id` | Update investment | `{ ... }` | `{ ... }` |
| DELETE | `/investments/:id` | Delete investment | - | `{ success: true }` |

## Loans (`/loans`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/loans` | Get all loans | - | `[ { id, type, principal, interestRate, outstanding, ... } ]` |
| POST | `/loans` | Record a new loan | `{ type, lender, principal, interestRate, startDate, ... }` | `{ id, ... }` |
| POST | `/loans/:id/payment` | Record a loan repayment | `{ amount, date }` | `{ newOutstandingBalance, ... }` |
| DELETE | `/loans/:id` | Delete a loan record | - | `{ success: true }` |

## Reminders (`/reminders`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/reminders` | Get active reminders | - | `[ { id, title, amount, dueDate, status, ... } ]` |
| POST | `/reminders` | Create a reminder | `{ title, amount, dueDate, type }` | `{ id, ... }` |
| PUT | `/reminders/:id/complete` | Mark reminder as completed/paid | - | `{ success: true, ... }` |
| DELETE | `/reminders/:id` | Delete reminder | - | `{ success: true }` |

## AI Tools (`/ai`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| POST | `/ai/financial-advice` | Get AI financial advice | `{ question }` | `{ answer: "..." }` |
| POST | `/ai/analyze-expenses` | Analyze expenses for insights | `{ expenses: [...] }` | `{ insights: "...", savingsSuggestions: [...] }` |

## Financial Data (`/financial`)
| Method | Endpoint | Description | Request Body | Response |
| - | - | - | - | - |
| GET | `/financial/stock/:symbol` | Get real-time stock price | - | `{ symbol, price, change, ... }` |
| GET | `/financial/news` | Get financial news | `Query Params: ?query=...` | `[ { title, source, url, time, ... } ]` |
| GET | `/financial/crypto` | Get crypto prices | `Query Params: ?ids=bitcoin,ethereum` | `{ ... }` |

## Notes
- Ensure all secured endpoints (everything except `/auth/login` and `/auth/register`) require an `Authorization: Bearer <token>` header.
- The frontend expects standard HTTP status codes (200 OK, 201 Created, 400 Bad Request, 401 Unauthorized, 500 Server Error).
