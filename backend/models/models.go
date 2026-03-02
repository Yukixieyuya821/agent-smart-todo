package models

import (
	"database/sql/driver"
	"encoding/json"
	"fmt"
	"time"
)

// StringSlice 支持 JSON 数组存储到 SQLite
type StringSlice []string

func (s StringSlice) Value() (driver.Value, error) {
	b, err := json.Marshal(s)
	return string(b), err
}

func (s *StringSlice) Scan(value interface{}) error {
	if value == nil {
		*s = StringSlice{}
		return nil
	}
	return json.Unmarshal([]byte(fmt.Sprintf("%s", value)), s)
}

type User struct {
	ID           string    `gorm:"primaryKey" json:"id"`
	Email        string    `gorm:"uniqueIndex" json:"email"`
	PasswordHash string    `json:"-"`
	CreatedAt    time.Time `json:"created_at"`
}

type Todo struct {
	ID          string     `gorm:"primaryKey" json:"id"`
	UserID      string     `gorm:"index" json:"user_id"`
	Title       string     `json:"title"`
	Description string     `json:"description"`
	Status      string      `gorm:"default:todo" json:"status"`
	Priority    string      `gorm:"default:medium" json:"priority"`
	Category    string      `json:"category"`
	Tags        StringSlice `gorm:"type:text" json:"tags"`
	DueDate     *time.Time `json:"due_date"`
	CompletedAt *time.Time `json:"completed_at"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
}

// Request / Response types

type RegisterRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required,min=6"`
}

type LoginRequest struct {
	Email    string `json:"email" binding:"required,email"`
	Password string `json:"password" binding:"required"`
}

type AuthResponse struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

type CreateTodoRequest struct {
	Title       string     `json:"title" binding:"required"`
	Description string     `json:"description"`
	Priority    string     `json:"priority"`
	Category    string     `json:"category"`
	Tags        StringSlice `json:"tags"`
	DueDate     *time.Time  `json:"due_date"`
}

type UpdateTodoRequest struct {
	Title       *string    `json:"title"`
	Description *string    `json:"description"`
	Status      *string    `json:"status"`
	Priority    *string    `json:"priority"`
	Category    *string    `json:"category"`
	Tags        *StringSlice `json:"tags"`
	DueDate     *time.Time `json:"due_date"`
}

type AIParseRequest struct {
	Text string `json:"text" binding:"required"`
}

type AIParseResponse struct {
	Title    string `json:"title"`
	Priority string `json:"priority"`
	Category string `json:"category"`
	DueDate  string `json:"due_date,omitempty"`
}

type StatsSummary struct {
	Total      int64            `json:"total"`
	Completed  int64            `json:"completed"`
	Pending    int64            `json:"pending"`
	Overdue    int64            `json:"overdue"`
	ByStatus   map[string]int64 `json:"by_status"`
	ByPriority map[string]int64 `json:"by_priority"`
	ByCategory map[string]int64 `json:"by_category"`
}

type AIClassifyRequest struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
}

type AIClassifyResponse struct {
	Category string `json:"category"`
}

type AISuggestPriorityRequest struct {
	Title       string `json:"title" binding:"required"`
	Description string `json:"description"`
	DueDate     string `json:"due_date"`
}

type AISuggestPriorityResponse struct {
	Priority string `json:"priority"`
	Reason   string `json:"reason"`
}

type TrendPoint struct {
	Date      string `json:"date"`
	Created   int64  `json:"created"`
	Completed int64  `json:"completed"`
}
