package handlers

import (
	"net/http"
	"strconv"
	"time"
	"todo-assistant/database"
	"todo-assistant/models"

	"github.com/gin-gonic/gin"
)

func GetStats(c *gin.Context) {
	userID := c.GetString("user_id")

	var summary models.StatsSummary
	summary.ByStatus = make(map[string]int64)
	summary.ByPriority = make(map[string]int64)
	summary.ByCategory = make(map[string]int64)

	// Total count
	database.DB.Model(&models.Todo{}).Where("user_id = ?", userID).Count(&summary.Total)

	// Completed count
	database.DB.Model(&models.Todo{}).Where("user_id = ? AND status = ?", userID, "done").Count(&summary.Completed)

	// Pending count
	database.DB.Model(&models.Todo{}).Where("user_id = ? AND status != ?", userID, "done").Count(&summary.Pending)

	// Overdue count
	now := time.Now()
	database.DB.Model(&models.Todo{}).Where("user_id = ? AND status != ? AND due_date IS NOT NULL AND due_date < ?", userID, "done", now).Count(&summary.Overdue)

	// By status
	type StatusCount struct {
		Status string
		Count  int64
	}
	var statusCounts []StatusCount
	database.DB.Model(&models.Todo{}).Select("status, count(*) as count").Where("user_id = ?", userID).Group("status").Scan(&statusCounts)
	for _, sc := range statusCounts {
		summary.ByStatus[sc.Status] = sc.Count
	}

	// By priority
	type PriorityCount struct {
		Priority string
		Count    int64
	}
	var priorityCounts []PriorityCount
	database.DB.Model(&models.Todo{}).Select("priority, count(*) as count").Where("user_id = ?", userID).Group("priority").Scan(&priorityCounts)
	for _, pc := range priorityCounts {
		summary.ByPriority[pc.Priority] = pc.Count
	}

	// By category
	type CategoryCount struct {
		Category string
		Count    int64
	}
	var categoryCounts []CategoryCount
	database.DB.Model(&models.Todo{}).Select("category, count(*) as count").Where("user_id = ? AND category != ''", userID).Group("category").Scan(&categoryCounts)
	for _, cc := range categoryCounts {
		summary.ByCategory[cc.Category] = cc.Count
	}

	c.JSON(http.StatusOK, summary)
}

func GetTrend(c *gin.Context) {
	userID := c.GetString("user_id")

	// Default to last 7 days
	days := 7
	if d := c.Query("days"); d != "" {
		if parsed, err := strconv.Atoi(d); err == nil && parsed > 0 && parsed <= 90 {
			days = parsed
		}
	}

	var trend []models.TrendPoint
	now := time.Now()

	for i := days - 1; i >= 0; i-- {
		date := now.AddDate(0, 0, -i)
		dateStr := date.Format("2006-01-02")
		startOfDay := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, date.Location())
		endOfDay := startOfDay.AddDate(0, 0, 1)

		var created int64
		database.DB.Model(&models.Todo{}).
			Where("user_id = ? AND created_at >= ? AND created_at < ?", userID, startOfDay, endOfDay).
			Count(&created)

		var completed int64
		database.DB.Model(&models.Todo{}).
			Where("user_id = ? AND completed_at >= ? AND completed_at < ?", userID, startOfDay, endOfDay).
			Count(&completed)

		trend = append(trend, models.TrendPoint{
			Date:      dateStr,
			Created:   created,
			Completed: completed,
		})
	}

	c.JSON(http.StatusOK, trend)
}
