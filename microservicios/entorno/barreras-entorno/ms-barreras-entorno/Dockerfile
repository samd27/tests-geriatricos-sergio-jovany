# Etapa 1: Construcción con Maven y JDK 21
FROM maven:3.9-eclipse-temurin-21 AS build
WORKDIR /app

# Copia de descriptor de dependencias para aprovechar caché de Docker
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copia de código fuente y empaquetado del JAR
COPY src ./src
RUN mvn clean package -DskipTests -B

# Etapa 2: Imagen de ejecución ligera con JRE 21
FROM eclipse-temurin:21-jre-alpine
WORKDIR /app

# Creación de usuario sin privilegios para seguridad en contenedores
RUN addgroup -S geriatria && adduser -S geriatria -G geriatria

COPY --from=build /app/target/*.jar app.jar
RUN chown -R geriatria:geriatria /app

USER geriatria

EXPOSE 8005

ENTRYPOINT ["java", "-XX:+UseSerialGC", "-XX:MaxRAMPercentage=75.0", "-jar", "app.jar"]
