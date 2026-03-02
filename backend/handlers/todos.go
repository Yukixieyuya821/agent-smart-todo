package handlers

import (
	"net/http"
	"time"
	"todo-assistant/database"
	"todo-assistant/models"

	"github.com/gin-gonic/gin"
)

func GetTodos(c *gin.Context) {
	userID := c.GetString("user_id")

	query := database.DB.Where("user_id = ?", userID)

	if status := c.Query("status"); status != "" {
		query = query.Where("status = ?", status)
	}
	if priority := c.Query("priority"); priority != "" {
		query = query.Where("priority = ?", priority)
	}
	if category := c.Query("category"); category != "" {
		query = query.Where("category = ?", category)
	}

	var todos []models.Todo
	if err := query.Order("created_at DESC").Find(&todos).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to fetch todos"})
		return
	}

	c.JSON(http.StatusOK, todos)
}

func CreateTodo(c *gin.Context) {
	userID := c.GetString("user_id")

	var req models.CreateTodoRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	priority := req.Priority
	if priority == "" {
		priority = "medium"
	}

	todo := models.Todo{
		ID:          generateID(),
		UserID:      userID,
		Title:       req.Title,
		Description: req.Description,
		Status:      "todo",
		Priority:    priority,
		Category:    req.Category,
		Tags:        req.Tags,
		DueDate:     req.DueDate,
	}

	if err := database.DB.Create(&todo).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to create todo"})
		return
	}

	c.JSON(http.StatusCreated, todo)
}

func UpdateTodo(c *gin.Context) {
	userID := c.GetString("user_id")
	todoID := c.Param("id")

	var todo models.Todo
	if err := database.DB.Where("id = ? AND user_id = ?", todoID, userID).First(&todo).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Todo not found"})
		return
	}

	var req models.UpdateTodoRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Validate status and priority values
	validStatuses := map[string]bool{"todo": true, "in_progress": true, "done": true}
	validPriorities := map[string]bool{"low": true, "medium": true, "high": true}

	if req.Status != nil && !validStatuses[*req.Status] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid status. Must be one of: todo, in_progress, done"})
		return
	}
	if req.Priority != nil && !validPriorities[*req.Priority] {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid priority. Must be one of: low, medium, high"})
		return
	}

	updates := map[string]interface{}{}
	if req.Title != nil {
		updates["title"] = *req.Title
	}
	if req.Description != nil {
		updates["description"] = *req.Description
	}
	if req.Status != nil {
		updates["status"] = *req.Status
	}
	if req.Priority != nil {
		updates["priority"] = *req.Priority
	}
	if req.Category != nil {
		updates["category"] = *req.Category
	}
	if req.Tags != nil {
		updates["tags"] = *req.Tags
	}
	if req.DueDate != nil {
		updates["due_date"] = req.DueDate
	}

	if err := database.DB.Model(&todo).Updates(updates).Error; err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": "Failed to update todo"})
		return
	}

	database.DB.First(&todo, "id = ?", todoID)
	c.JSON(http.StatusOK, todo)
}

func DeleteTodo(c *gin.Context) {
	userID := c.GetString("user_id")
	todoID := c.Param("id")

	result := database.DB.Where("id = ? AND user_id = ?", todoID, userID).Delete(&models.Todo{})
	if result.RowsAffected == 0 {
		c.JSON(http.StatusNotFound, gin.H{"error": "Todo not found"})
		return
	}

	c.JSON(http.StatusOK, gin.H{"message": "Todo deleted"})
}

func CompleteTodo(c *gin.Context) {
	userID := c.GetString("user_id")
	todoID := c.Param("id")

	var todo models.Todo
	if err := database.DB.Where("id = ? AND user_id = ?", todoID, userID).First(&todo).Error; err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Todo not found"})
		return
	}

	if todo.Status == "done" {
		// Toggle back to in_progress
		database.DB.Model(&todo).Updates(map[string]interface{}{
			"status":       "in_progress",
			"completed_at": nil,
		})
	} else {
		now := time.Now()
		database.DB.Model(&todo).Updates(map[string]interface{}{
			"status":       "done",
			"completed_at": &now,
		})
	}

	database.DB.First(&todo, "id = ?", todoID)
	c.JSON(http.StatusOK, todo)
}
