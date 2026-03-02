package handlers

import (
	"net/http"
	"strings"
	"time"
	"todo-assistant/models"

	"github.com/gin-gonic/gin"
)

func AIParse(c *gin.Context) {
	var req models.AIParseRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	text := strings.ToLower(req.Text)
	result := models.AIParseResponse{
		Title:    req.Text,
		Priority: "medium",
		Category: "",
	}

	// Priority detection (English + Chinese)
	if strings.Contains(text, "urgent") || strings.Contains(text, "asap") || strings.Contains(text, "immediately") ||
		strings.Contains(text, "紧急") || strings.Contains(text, "尽快") || strings.Contains(text, "立即") || strings.Contains(text, "马上") {
		result.Priority = "high"
	} else if strings.Contains(text, "important") || strings.Contains(text, "重要") || strings.Contains(text, "今天") || strings.Contains(text, "必须") {
		result.Priority = "high"
	} else if strings.Contains(text, "low priority") || strings.Contains(text, "whenever") || strings.Contains(text, "no rush") ||
		strings.Contains(text, "不急") || strings.Contains(text, "有空") || strings.Contains(text, "随时") {
		result.Priority = "low"
	}

	// Category detection (English + Chinese)
	categoryKeywords := map[string][]string{
		"work":     {"meeting", "report", "project", "deadline", "presentation", "email", "office", "会议", "报告", "项目", "截止", "演示", "邮件", "办公", "工作", "出差", "客户"},
		"personal": {"buy", "shopping", "grocery", "gym", "exercise", "doctor", "appointment", "购物", "买", "超市", "健身", "锻炼", "预约", "个人", "家庭", "家务"},
		"study":    {"study", "learn", "read", "book", "course", "homework", "exam", "review", "学习", "课程", "阅读", "读书", "作业", "考试", "复习", "培训", "教程"},
		"health":   {"health", "medicine", "workout", "diet", "sleep", "doctor", "hospital", "健康", "吃药", "运动", "饮食", "睡眠", "医生", "医院", "体检"},
	}

	for cat, keywords := range categoryKeywords {
		for _, kw := range keywords {
			if strings.Contains(text, kw) {
				result.Category = cat
				break
			}
		}
		if result.Category != "" {
			break
		}
	}

	// Due date detection (English + Chinese)
	if strings.Contains(text, "today") || strings.Contains(text, "今天") {
		result.DueDate = time.Now().Format("2006-01-02")
	} else if strings.Contains(text, "tomorrow") || strings.Contains(text, "明天") {
		result.DueDate = time.Now().AddDate(0, 0, 1).Format("2006-01-02")
	} else if strings.Contains(text, "next week") || strings.Contains(text, "下周") || strings.Contains(text, "下星期") {
		result.DueDate = time.Now().AddDate(0, 0, 7).Format("2006-01-02")
	} else if strings.Contains(text, "next month") || strings.Contains(text, "下个月") || strings.Contains(text, "下月") {
		result.DueDate = time.Now().AddDate(0, 1, 0).Format("2006-01-02")
	}

	c.JSON(http.StatusOK, result)
}

// classifyText determines the category based on title and description keywords
func classifyText(text string) string {
	lower := strings.ToLower(text)
	categoryKeywords := map[string][]string{
		"work":     {"meeting", "report", "project", "deadline", "presentation", "email", "office", "会议", "报告", "项目", "截止", "演示", "邮件", "办公", "工作", "出差", "客户"},
		"personal": {"buy", "shopping", "grocery", "gym", "exercise", "doctor", "appointment", "购物", "买", "超市", "健身", "锻炼", "预约", "个人", "家庭", "家务"},
		"study":    {"study", "learn", "read", "book", "course", "homework", "exam", "review", "学习", "课程", "阅读", "读书", "作业", "考试", "复习", "培训", "教程"},
		"health":   {"health", "medicine", "workout", "diet", "sleep", "doctor", "hospital", "健康", "吃药", "运动", "饮食", "睡眠", "医生", "医院", "体检"},
	}
	for cat, keywords := range categoryKeywords {
		for _, kw := range keywords {
			if strings.Contains(lower, kw) {
				return cat
			}
		}
	}
	return ""
}

func AIClassify(c *gin.Context) {
	var req models.AIClassifyRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	combined := req.Title + " " + req.Description
	category := classifyText(combined)

	c.JSON(http.StatusOK, models.AIClassifyResponse{Category: category})
}

func AISuggestPriority(c *gin.Context) {
	var req models.AISuggestPriorityRequest
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	combined := strings.ToLower(req.Title + " " + req.Description)
	priority := "medium"
	reason := "Default priority"

	// Check for high priority keywords
	if strings.Contains(combined, "urgent") || strings.Contains(combined, "asap") || strings.Contains(combined, "immediately") ||
		strings.Contains(combined, "紧急") || strings.Contains(combined, "尽快") || strings.Contains(combined, "立即") || strings.Contains(combined, "马上") ||
		strings.Contains(combined, "important") || strings.Contains(combined, "重要") || strings.Contains(combined, "必须") {
		priority = "high"
		reason = "Contains high-priority keywords"
	} else if strings.Contains(combined, "low priority") || strings.Contains(combined, "whenever") || strings.Contains(combined, "no rush") ||
		strings.Contains(combined, "不急") || strings.Contains(combined, "有空") || strings.Contains(combined, "随时") {
		priority = "low"
		reason = "Contains low-priority keywords"
	}

	// Check due date proximity
	if req.DueDate != "" && priority != "high" {
		if dueTime, err := time.Parse("2006-01-02", req.DueDate); err == nil {
			daysUntilDue := int(time.Until(dueTime).Hours() / 24)
			if daysUntilDue <= 1 {
				priority = "high"
				reason = "Due date is within 1 day"
			} else if daysUntilDue <= 3 {
				priority = "high"
				reason = "Due date is within 3 days"
			}
		}
	}

	c.JSON(http.StatusOK, models.AISuggestPriorityResponse{
		Priority: priority,
		Reason:   reason,
	})
}
