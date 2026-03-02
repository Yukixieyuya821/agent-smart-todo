package main

import (
	"log"
	"todo-assistant/config"
	"todo-assistant/database"
	"todo-assistant/handlers"
	"todo-assistant/middleware"

	"github.com/gin-contrib/cors"
	"github.com/gin-gonic/gin"
)

func main() {
	config.Init()
	database.Init()

	r := gin.Default()

	// CORS configuration
	r.Use(cors.New(cors.Config{
		AllowOrigins:     []string{"http://localhost:5173"},
		AllowMethods:     []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowHeaders:     []string{"Origin", "Content-Type", "Authorization"},
		ExposeHeaders:    []string{"Content-Length"},
		AllowCredentials: true,
	}))

	// Public routes
	auth := r.Group("/api/auth")
	{
		auth.POST("/register", handlers.Register)
		auth.POST("/login", handlers.Login)
		auth.POST("/logout", handlers.Logout)
	}

	// Protected routes
	api := r.Group("/api")
	api.Use(middleware.AuthRequired())
	{
		api.GET("/todos", handlers.GetTodos)
		api.POST("/todos", handlers.CreateTodo)
		api.PUT("/todos/:id", handlers.UpdateTodo)
		api.DELETE("/todos/:id", handlers.DeleteTodo)
		api.PATCH("/todos/:id/complete", handlers.CompleteTodo)

		api.POST("/ai/parse", handlers.AIParse)
		api.POST("/ai/classify", handlers.AIClassify)
		api.POST("/ai/suggest-priority", handlers.AISuggestPriority)
		api.GET("/stats/summary", handlers.GetStats)
		api.GET("/stats/trend", handlers.GetTrend)
	}

	log.Printf("Server starting on port %s", config.ServerPort)
	if err := r.Run(":" + config.ServerPort); err != nil {
		log.Fatalf("Failed to start server: %v", err)
	}
}
