package com.example.demo.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurationSupport;

@Configuration 
public class CorsConfig {
    
    @Bean 
    public WebMvcConfigurer corsConfigurer() {
        
    }
}
