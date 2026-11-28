package com.pmh;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.ConfigurableApplicationContext;

@SpringBootApplication
public class PmhApplication {
    public static void main(String[] args) {
        ConfigurableApplicationContext context = SpringApplication.run(PmhApplication.class, args);
        if (context.getEnvironment().matchesProfiles("migrate")) {
            System.exit(SpringApplication.exit(context));
        }
    }
}
