FROM gradle:8.14-jdk21 AS build
WORKDIR /app
COPY . .
RUN gradle --no-daemon test bootJar
FROM eclipse-temurin:21-jre
WORKDIR /app
COPY --from=build /app/build/libs/ons-api-0.1.0.jar app.jar
RUN useradd --system ons
USER ons
EXPOSE 8080
ENTRYPOINT ["java","-jar","app.jar"]
