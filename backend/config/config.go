package config

import "os"

var (
	JWTSecret  string
	DBPath     string
	ServerPort string
)

func Init() {
	JWTSecret = getEnv("JWT_SECRET", "tA$9kPm2xVbN7wQzR4jL6sCdF8hYeU0g")
	DBPath = getEnv("DB_PATH", "todo.db")
	ServerPort = getEnv("SERVER_PORT", "8080")
}

func getEnv(key, fallback string) string {
	if val := os.Getenv(key); val != "" {
		return val
	}
	return fallback
}
